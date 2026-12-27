import ChatBubble from "@/components/ai/ChatBubble";
import { ThemedText } from "@/components/ThemedText";
import { Feather } from "@/components/ui/Icons";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { describeCoachStep, type CoachProgress } from "@/lib/ai/coachProgress";
import { getTodayString } from "@/lib/dateUtils";
import React from "react";
import { ActivityIndicator, View } from "react-native";

/** Shown until the server reports its first step. */
const SENDING_LABEL = "Sending your message";

type StepRowProps = {
  label: string;
  isRunning: boolean;
};

function StepRow({ label, isRunning }: StepRowProps) {
  const theme = useColorScheme() ?? "light";

  return (
    <View className="flex-row items-center">
      <View className="w-5 items-center">
        {isRunning ? (
          <ActivityIndicator size="small" color={Colors[theme].highlight} />
        ) : (
          <Feather name="check" size={14} color={Colors[theme].mutedText} />
        )}
      </View>
      <ThemedText
        className="ml-2 shrink text-sm"
        style={isRunning ? undefined : { color: Colors[theme].mutedText }}
      >
        {label}
      </ThemedText>
    </View>
  );
}

/**
 * The coach's side of the chat while a reply is being made: the steps it is
 * taking, then the reply itself as it is written.
 */
export default function CoachProgressBubble({
  progress: { steps, text },
}: {
  progress: CoachProgress;
}) {
  const theme = useColorScheme() ?? "light";

  if (text) return <ChatBubble message={{ role: "model", text }} isStreaming />;

  const today = getTodayString();
  const labels =
    steps.length === 0
      ? [SENDING_LABEL]
      : steps.map((step) => describeCoachStep(step, today));
  const running = labels[labels.length - 1];

  return (
    <View
      className="mb-3 max-w-[85%] self-start rounded-3xl px-4 py-2"
      style={{
        backgroundColor: Colors[theme].cardBackground,
        borderWidth: 1,
        borderColor: Colors[theme].cardBorderColor,
      }}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={running}
    >
      {labels.map((label, index) => (
        <StepRow
          key={index}
          label={label}
          isRunning={index === labels.length - 1}
        />
      ))}
    </View>
  );
}
