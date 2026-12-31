import ChatBubble from "@/components/ai/ChatBubble";
import ChatComposer from "@/components/ai/ChatComposer";
import CoachHeader from "@/components/ai/CoachHeader";
import CoachDisclaimer from "@/components/ai/CoachDisclaimer";
import CoachReply from "@/components/ai/CoachReply";
import ProgramProposalCard from "@/components/ai/ProgramProposalCard";
import SuggestionPills from "@/components/ai/SuggestionPills";
import { ThemedText } from "@/components/ThemedText";
import { GlassPage } from "@/components/ui/GlassPage";
import { queryKeys } from "@/constants/QueryKeys";
import { useActiveProgramContext } from "@/context/ActiveProgramContext";
import { useChatContext } from "@/context/ChatContext";
import { useFollowEnd } from "@/hooks/useFollowEnd";
import { useGlassHeader } from "@/hooks/useGlassHeader";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import type { CoachStep } from "@/lib/ai/coachProgress";
import { logEvent } from "@/lib/analytics/client";
import { addLabel, getAllLabels } from "@/lib/firebase/label";
import { addProgram } from "@/lib/firebase/program";
import { reconcileProgramLabels } from "@/lib/programLabels";
import { ProgramSchema } from "@/types/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useScrollToTop } from "expo-router";
import React, { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { z } from "zod";

/** Between the header and the chat, and between the chat and the composer. */
const TOP_GAP = 20;
const BOTTOM_GAP = 16;

type Program = z.infer<typeof ProgramSchema>;

const NO_STEPS: readonly CoachStep[] = [];

export default function AIScreen() {
  const [draft, setDraft] = useState("");
  const {
    messages,
    sendMessage,
    isSending,
    progress,
    sendError,
    isQuotaExhausted,
  } = useChatContext();
  // The layout already ends the page above the tab bar.
  const header = useGlassHeader({ bottomInset: 0 });
  const { followEnd, scrollToTop, scrollProps } = useFollowEnd(header.height);
  // Not the scroll view itself, or a growing reply would undo the scroll.
  useScrollToTop(useRef({ scrollToTop }));

  const queryClient = useQueryClient();
  const { handleMutationError } = useServerErrorHandler();

  const acceptProgramMutation = useMutation({
    mutationFn: async (program: Program) => {
      const existingLabels = await getAllLabels();

      const { days, missingLabels } = reconcileProgramLabels(
        program.days,
        existingLabels,
      );

      await Promise.all(missingLabels.map((label) => addLabel(label)));

      const programId = await addProgram(program.name, days);

      // labelsCreated is returned rather than recounted by the caller: only
      // reconcileProgramLabels knows which labels were missing, and any guess
      // made outside this function would be a different number wearing the
      // same name.
      return { programId, labelsCreated: missingLabels.length };
    },
    onError: (error) => {
      handleMutationError(error);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.labels.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.programs.all }),
      ]);
    },
  });

  const { selectProgram } = useActiveProgramContext();
  const [acceptedIndices, setAcceptedIndices] = useState<Set<number>>(
    new Set(),
  );

  const handleAccept = async (index: number, program: Program) => {
    try {
      const { programId, labelsCreated } =
        await acceptProgramMutation.mutateAsync(program);

      selectProgram(programId);
      setAcceptedIndices((prev) => new Set(prev).add(index));

      // The event the whole feature is judged on. Proposing a program is cheap;
      // proposing one somebody actually keeps is the thing worth measuring.
      logEvent("ai_program_accepted", {
        day_count: program.days.length,
        labels_created: labelsCreated,
      });

      // Also a program_created, so the programs funnel counts every program
      // however it was made. source is what keeps the two paths comparable.
      logEvent("program_created", {
        day_count: program.days.length,
        source: "ai",
      });

      router.push({
        pathname: "/(tabs)/profile",
        params: { scrollTo: "programs" },
      });
    } catch {
      // handleMutationError already showed the message — just don't navigate.
      logEvent("ai_program_accept_failed", {});
    }
  };

  /** Unless something else has been typed since. */
  const giveBack = (text: string) => setDraft((current) => current || text);

  const handleSend = () => {
    const text = draft.trim();
    if (!text) return;

    // Someone pressed send and nothing happened. The composer is disabled so
    // this is rare, but a user out of allowance jabbing at a dead button is
    // exactly the frustration that never reaches us any other way.
    if (isSending || isQuotaExhausted) {
      logEvent("ai_send_blocked", {
        reason: isQuotaExhausted ? "quota" : "sending",
      });
      return;
    }

    followEnd();
    sendMessage({ text, source: "composer" }, () => giveBack(text));
    setDraft("");
  };

  /** A pill sends straight away — the text is already complete. */
  const handleSuggestion = (text: string, index: number) => {
    if (isSending || isQuotaExhausted) return;

    logEvent("ai_suggestion_tapped", { suggestion_index: index });

    followEnd();
    sendMessage({ text, source: "pill" }, () => giveBack(text));
    setDraft("");
  };

  const turns: typeof messages = progress
    ? [...messages, { role: "model", ...progress }]
    : messages;

  return (
    <GlassPage header={<CoachHeader />} onHeaderHeight={header.onHeightChange}>
      <ScrollView
        {...scrollProps}
        {...header.scrollProps}
        className="flex-1 px-4"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: header.height + TOP_GAP,
          paddingBottom: BOTTOM_GAP,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {messages.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <ThemedText type="label">YOUR AI COACH</ThemedText>
            <ThemedText type="subtitle" className="text-center">
              Ask me anything about training
            </ThemedText>
            <ThemedText className="mt-2 text-center opacity-60">
              Form, programming, and how you train. Start typing below.
            </ThemedText>
            <SuggestionPills
              onSelect={handleSuggestion}
              disabled={isSending || isQuotaExhausted}
            />
          </View>
        ) : (
          turns.map((turn, index) => {
            // The running turn has the key its reply gets, so that the same
            // component goes on from the steps to the finished reply.
            if (turn.role === "user") {
              return <ChatBubble key={index} text={turn.text} />;
            }

            const { program } = turn;
            const isAccepted = acceptedIndices.has(index);

            return (
              <CoachReply
                key={index}
                steps={turn.steps ?? NO_STEPS}
                text={turn.text}
                isFinished={index < messages.length}
                precedingUserText={messages[index - 1]?.text}
              >
                {program && (
                  <ProgramProposalCard
                    program={program}
                    onAccept={() => handleAccept(index, program)}
                    onRegenerate={() => {
                      logEvent("ai_program_regenerated", {});
                      followEnd();
                      sendMessage({
                        text: "Regenerate that program with some variation.",
                        source: "regenerate",
                      });
                    }}
                    isDisabled={
                      isSending ||
                      acceptProgramMutation.isPending ||
                      isAccepted ||
                      // Regenerate sends a message, so it is gated by the same
                      // allowance as the composer.
                      isQuotaExhausted
                    }
                    isAccepted={isAccepted}
                  />
                )}
              </CoachReply>
            );
          })
        )}
      </ScrollView>

      <CoachDisclaimer />

      <ChatComposer
        value={draft}
        onChangeText={setDraft}
        onSend={handleSend}
        disabled={isSending || isQuotaExhausted}
        errorMessage={sendError}
      />
    </GlassPage>
  );
}
