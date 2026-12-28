import { FUNCTIONS_REGION } from "@/constants/firebase";
import { ProgramSchema, SubscriptionTierSchema } from "@/types/types";
import { z } from "zod";
import { parseCoachChunk, type CoachChunk } from "@/lib/ai/coachProgress";
import { isPostHogCollectionEnabled } from "@/lib/analytics/posthog";

import { getApp } from "@react-native-firebase/app";
import { getFunctions, httpsCallable } from "@react-native-firebase/functions";

/**
 * Everything the server tells us about our own allowance.
 *
 * `resetsAt` is nullable because a paid document whose RevenueCat webhook has
 * not landed yet genuinely has no known reset date. Rendering nothing is the
 * honest answer; inventing a date would promise something nobody told us.
 *
 * LENIENT WHERE BEING WRONG IS CHEAP. An installed build lives for months, and
 * the server will learn words this build never will. A tier it does not know
 * reads as "free" — the same direction as the server's parseTier — rather than
 * throwing, because a throw here fails a coach reply that was already billed.
 * The plan-card fields read as null when missing or unknown, so this build
 * also works against a server that has not been deployed yet.
 */
export const AiUsageSchema = z.object({
  percentUsed: z.number(),
  resetsAt: z.iso.datetime().nullable(),
  tier: SubscriptionTierSchema.catch("free"),
  activeUntil: z.iso.datetime().nullable().catch(null),
  billingPeriod: z.enum(["monthly", "yearly"]).nullable().catch(null),
});

export type AiUsage = z.infer<typeof AiUsageSchema>;

/**
 * A coach reply carries a full, fresh copy of the usage figures, so the caller
 * can drop it straight into the cache instead of merging a partial update.
 */
export const CoachResponseSchema = AiUsageSchema.extend({
  reply: z.string(),
  program: ProgramSchema.optional(),
});

export type CoachResponse = z.infer<typeof CoachResponseSchema>;

export interface CoachPrefs {
  repType: "fixed" | "range";
  measure: "kg" | "lbs";
}

export interface CoachHistoryMessage {
  role: "user" | "model";
  text: string;
}

export interface CoachRequest {
  message: string;
  history: CoachHistoryMessage[];
  today: string;
  prefs: CoachPrefs;
  /** Groups turns from the open coach chat in AI Observability. */
  conversationId: string;
}

/**
 * Longer than the server's own 60-second limit, so a slow answer still arrives.
 *
 * Needed because neither native SDK reports a stream that ends before its
 * result (the connection closes cleanly when a server instance dies). Without
 * a limit here the chat would stay on "sending" until the app restarts.
 */
export const COACH_TIMEOUT_MS = 75_000;

const createTimeoutError = (): Error =>
  Object.assign(new Error("The coach did not finish answering in time."), {
    code: "deadline-exceeded",
  });

/**
 * Sends one message and reports progress through `onChunk` while the reply is
 * written. The returned response is the authoritative copy; chunks are only a
 * preview of it. A server that does not stream simply sends no chunks.
 */
export const callCoach = async (
  request: CoachRequest,
  onChunk: (chunk: CoachChunk) => void,
): Promise<CoachResponse> => {
  const coach = httpsCallable<
    CoachRequest & { analyticsConsent: boolean },
    unknown,
    unknown
  >(
    getFunctions(getApp(), FUNCTIONS_REGION),
    "chatWithCoach",
  );

  let isSettled = false;

  const readReply = async (): Promise<unknown> => {
    const { stream, data } = await coach.stream({
      ...request,
      analyticsConsent: isPostHogCollectionEnabled(),
    });
    // A refusal rejects both the stream and this promise. The stream throws
    // first, which would leave this one as an unhandled rejection.
    data.catch(() => undefined);

    for await (const value of stream) {
      const chunk = parseCoachChunk(value);
      if (chunk && !isSettled) onChunk(chunk);
    }

    return data;
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(createTimeoutError()), COACH_TIMEOUT_MS);
  });

  try {
    return CoachResponseSchema.parse(await Promise.race([readReply(), timeout]));
  } finally {
    isSettled = true;
    clearTimeout(timer);
  }
};

/**
 * The callable is still named getUsagePercentage on the server, though it now
 * answers the whole allowance question. Renaming it would orphan the deployed
 * function until someone deleted it by hand.
 */
export const callAiUsage = async (): Promise<AiUsage> => {
  const aiUsage = httpsCallable<undefined, unknown>(
    getFunctions(getApp(), FUNCTIONS_REGION),
    "getUsagePercentage",
  );

  const result = await aiUsage();

  return AiUsageSchema.parse(result.data);
};
