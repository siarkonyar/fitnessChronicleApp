import ChatBubble from "@/components/ai/ChatBubble";
import { ThemedText } from "@/components/ThemedText";
import { Feather } from "@/components/ui/Icons";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  toStepRows,
  type CoachProgress,
  type StepRow,
} from "@/lib/ai/coachProgress";
import { getTodayString } from "@/lib/dateUtils";
import React, { useEffect } from "react";
import { AccessibilityInfo, ActivityIndicator, Platform, View } from "react-native";

/** Shown until the server reports its first step. */
const SENDING_LABEL = "Sending your message";

function StepLine({ label, isRunning }: StepRow) {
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

function StepList({ steps }: Pick<CoachProgress, "steps">) {
  const theme = useColorScheme() ?? "light";
  const rows =
    steps.length === 0
      ? [{ label: SENDING_LABEL, isRunning: true }]
      : toStepRows(steps, getTodayString());
  const running = rows
    .filter(({ isRunning }) => isRunning)
    .map(({ label }) => label)
    .join(", ");

  // Android announces the live region below by itself; iOS has no such thing.
  useEffect(() => {
    if (Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(running);
    }
  }, [running]);

  return (
    <View
      className="mb-3 max-w-[85%] self-start rounded-3xl border px-4 py-2"
      style={{
        backgroundColor: Colors[theme].cardBackground,
        borderColor: Colors[theme].cardBorderColor,
      }}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={running}
    >
      {rows.map((row, index) => (
        <StepLine key={index} {...row} />
      ))}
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
  return text ? (
    <ChatBubble message={{ role: "model", text }} isStreaming />
  ) : (
    <StepList steps={steps} />
  );
}
