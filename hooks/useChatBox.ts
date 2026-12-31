import { queryKeys } from "@/constants/QueryKeys";
import { aiUsageQueryOptions } from "@/lib/ai/aiUsageQuery";
import { readRejectionReason } from "@/lib/ai/coachErrors";
import {
  applyCoachChunk,
  EMPTY_PROGRESS,
  type CoachProgress,
  type CoachStep,
} from "@/lib/ai/coachProgress";
import { callCoach, type CoachHistoryMessage } from "@/lib/ai/coachServer";
import { getTodayString } from "@/lib/dateUtils";
import { getDefaultMeasurement, getDefaultRepType } from "@/lib/offlineStorage";
import { ChatMessageSchema } from "@/types/types";
import { logEvent } from "@/lib/analytics/client";
import type { AiMessageSource } from "@/lib/analytics/events";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useServerErrorHandler } from "./useServerErrorHandler";

/** A reply also remembers what the coach did for it. Never sent back. */
type ChatMessage = z.infer<typeof ChatMessageSchema> & {
  steps?: readonly CoachStep[];
};

type ChatError = {
  message: string;
  /** Quota is terminal for the period; a rate limit clears on its own. */
  isQuota: boolean;
};

/**
 * What sendMessage takes.
 *
 * `source` exists only for analytics, which is why it travels beside the text
 * rather than inside it. Knowing that a message came from a suggestion pill
 * rather than the composer is the difference between "people use the coach" and
 * "people tap the shortcuts we wrote for them" — and only the caller knows
 * which affordance was used.
 */
export interface SendMessageInput {
  text: string;
  source: AiMessageSource;
}

/** What the mutation runs with: the input plus the history at send time. */
type SendMessageVariables = SendMessageInput & {
  history: CoachHistoryMessage[];
};

/** The coach only needs who said what; proposed programs stay on the device. */
const toHistory = (messages: ChatMessage[]): CoachHistoryMessage[] =>
  messages.map(({ role, text }) => ({ role, text }));

const QUOTA_MESSAGE = "You've used your AI coach allowance for this month.";
const RATE_LIMIT_MESSAGE =
  "You're sending messages too quickly. Give it a moment.";
const GENERIC_ERROR_MESSAGE = "Couldn't reach your coach. Please try again.";

/** The usage bar reaches this at exactly the point the server starts refusing. */
const QUOTA_EXHAUSTED_PERCENT = 100;

/**
 * A local conversation boundary for AI Observability, not an identifier used
 * for authentication or storage. It rotates whenever the user clears chat.
 */
const createConversationId = (): string =>
  `coach-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function useChatBox() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sendError, setSendError] = useState<ChatError | null>(null);
  // Kept apart from `messages`: a half-written reply must never be sent back
  // to the coach as history or offered for reporting. Null when not sending.
  const [progress, setProgress] = useState<CoachProgress | null>(null);
  /** The steps of the running turn, for the reply that ends it. */
  const stepsRef = useRef<readonly CoachStep[]>([]);
  const { handleMutationError, handleQueryError } = useServerErrorHandler();
  const queryClient = useQueryClient();

  // The query cache is the only holder of this figure. A parallel useState
  // would drift: the cache is what gets persisted to AsyncStorage, so a value
  // kept only in state is lost on close and the stale cached one comes back.
  //
  // Options come from one shared definition rather than being spelled out
  // here, because useSubscriptionTier reads the same key — see aiUsageQuery.ts
  // for why two inline copies are a render-order bug waiting to happen.
  const {
    data: usage,
    error: usageError,
    isLoading: isUsageLoading,
  } = useQuery(aiUsageQueryOptions());

  // Optional-chained rather than destructured with a default, because the
  // persisted cache can rehydrate a bare number written by a build from before
  // this endpoint returned an object. Reading a property off it yields
  // undefined instead of throwing, and staleTime 0 refetches the real shape
  // immediately.
  const percentUsed = usage?.percentUsed ?? null;

  useEffect(() => {
    if (usageError) handleQueryError(usageError);
  }, [usageError, handleQueryError]);

  // A ref, not state: this is written and read inside mutation callbacks and
  // must never trigger a render. Storing it in state would re-render the whole
  // chat twice per message purely to time it.
  const sentAtRef = useRef<number | null>(null);
  const conversationIdRef = useRef<string | null>(null);

  const conversationId = (): string => {
    if (conversationIdRef.current === null) {
      conversationIdRef.current = createConversationId();
    }

    return conversationIdRef.current;
  };

  /** Milliseconds since the send that is currently in flight, or 0. */
  const elapsedMs = () =>
    sentAtRef.current === null ? 0 : Date.now() - sentAtRef.current;

  const sendMessageMutation = useMutation({
    mutationFn: async ({ text, history }: SendMessageVariables) => {
      const [isRepsFixed, measure] = await Promise.all([
        getDefaultRepType(),
        getDefaultMeasurement(),
      ]);

      return callCoach(
        {
          message: text,
          history,
          today: getTodayString(),
          prefs: { repType: isRepsFixed ? "fixed" : "range", measure },
          conversationId: conversationId(),
        },
        (chunk) => {
          if (chunk.type === "status") {
            const { type: _type, ...step } = chunk;
            stepsRef.current = [...stepsRef.current, step];
          }
          setProgress((prev) => applyCoachChunk(prev ?? EMPTY_PROGRESS, chunk));
        },
      );
    },
    onMutate: ({ text, source, history }: SendMessageVariables) => {
      setMessages((prev) => [...prev, { role: "user", text }]);
      setSendError(null);
      setProgress(EMPTY_PROGRESS);
      stepsRef.current = [];

      const sentAt = Date.now();
      sentAtRef.current = sentAt;

      // Length, never the text. What someone asks their coach is theirs.
      logEvent("ai_message_sent", {
        source,
        message_length: text.length,
        history_length: history.length,
      });

      return { sentAt };
    },
    onSuccess: ({ reply, program, ...nextUsage }) => {
      // Cleared in the same update that adds the full reply, so the preview
      // and the message are never on screen together.
      setProgress(null);
      const steps = stepsRef.current;
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: reply,
          ...(program && { program }),
          ...(steps.length > 0 && { steps }),
        },
      ]);
      // Written into the cache, not into local state, so the persisted copy
      // matches what's on screen — otherwise the next open rehydrates the old
      // figure and the bar reads stale until another message is sent.
      //
      // The whole usage object goes in, not just the percentage: the reply
      // carries a complete, fresh copy, so replacing the cached value wholesale
      // cannot leave a stale reset date sitting beside a fresh percentage.
      queryClient.setQueryData(queryKeys.aiUsage.all, nextUsage);

      logEvent("ai_response_received", {
        latency_ms: elapsedMs(),
        has_program: Boolean(program),
        percent_used: nextUsage.percentUsed,
      });
    },
    onError: (error, _variables, started) => {
      setProgress(null);
      // Without a connection the send is refused before onMutate, so there is
      // no message to take back: the last one belongs to an earlier turn.
      if (started) setMessages((prev) => prev.slice(0, -1));
      const latencyMs = started ? Date.now() - started.sentAt : 0;

      const reason = readRejectionReason(error);

      if (reason) {
        logEvent("ai_response_failed", {
          reason,
          latency_ms: latencyMs,
        });

        setSendError({
          message: reason === "rate_limit" ? RATE_LIMIT_MESSAGE : QUOTA_MESSAGE,
          isQuota: reason === "quota",
        });
        return;
      }

      // Offline gets its own alert — the banner would be a weaker duplicate.
      // Only speak up when nothing else did.
      const wasHandled = handleMutationError(error);
      if (!wasHandled) {
        setSendError({ message: GENERIC_ERROR_MESSAGE, isQuota: false });
      }

      // handleMutationError returning true means it recognised the failure as
      // being offline, which is the one cause worth separating from the rest —
      // it says nothing about the coach.
      logEvent("ai_response_failed", {
        reason: wasHandled ? "offline" : "unknown",
        latency_ms: latencyMs,
      });
    },
  });

  const { mutate } = sendMessageMutation;

  // isPending disables the buttons only after the next render, so two quick
  // taps could both send, and their streamed replies would mix.
  const isInFlightRef = useRef(false);

  // History is captured HERE, from the conversation the user is looking at
  // when they press send. Reading `messages` inside mutationFn instead picks
  // up whichever render is current when TanStack calls it — and onMutate has
  // usually appended the new message by then, so it went to the server twice:
  // once as `message`, once as the last history item.
  //
  // onNotAnswered lets the caller give the text back: a failed turn leaves the
  // conversation, so it would otherwise have to be typed again.
  const sendMessage = useCallback(
    (input: SendMessageInput, onNotAnswered?: () => void) => {
      if (isInFlightRef.current) return;

      isInFlightRef.current = true;
      mutate(
        { ...input, history: toHistory(messages) },
        {
          onError: onNotAnswered,
          onSettled: () => {
            isInFlightRef.current = false;
          },
        },
      );
    },
    [messages, mutate],
  );

  const clearChat = useCallback(() => {
    logEvent("ai_chat_cleared", { message_count: messages.length });

    setMessages([]);
    setSendError(null);
    conversationIdRef.current = null;
  }, [messages.length]);

  // Derived, not stored: a boolean kept in state would need to be re-synced every
  // time percentUsed moves, and would drift the moment one update was missed.
  const isQuotaExhausted =
    sendError?.isQuota === true ||
    (percentUsed !== null && percentUsed >= QUOTA_EXHAUSTED_PERCENT);

  // A dead input with no explanation reads as a broken app. Someone who opens
  // the chat already at 100% has never sent the message that would have
  // produced an error, so the quota message has to stand on its own — and it
  // outranks a leftover rate-limit notice, which is not why they're locked out.
  const bannerMessage = isQuotaExhausted
    ? QUOTA_MESSAGE
    : (sendError?.message ?? null);

  return {
    messages,
    sendMessage,
    isSending: sendMessageMutation.isPending,
    progress,
    clearChat,
    percentUsed,
    isUsageLoading,
    sendError: bannerMessage,
    isQuotaExhausted,
  };
}
