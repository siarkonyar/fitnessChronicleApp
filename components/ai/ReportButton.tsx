import { ThemedText } from "@/components/ThemedText";
import { Feather } from "@/components/ui/Icons";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { buildReportMailto, REPORT_EMAIL_ADDRESS } from "@/lib/ai/report";
import React from "react";
import { Alert, Linking, Pressable } from "react-native";

export interface ReportButtonProps {
  /** The answer to report. */
  text: string;
  /** The user message the coach was replying to, included for context. */
  precedingUserText?: string;
}

export function ReportButton({ text, precedingUserText }: ReportButtonProps) {
  const theme = useColorScheme() ?? "light";

  const report = (): void => {
    Linking.openURL(buildReportMailto(text, precedingUserText)).catch(() => {
      Alert.alert(
        "Couldn't open Mail",
        `Please email ${REPORT_EMAIL_ADDRESS} to report this answer.`,
      );
    });
  };

  return (
    <Pressable
      onPress={report}
      hitSlop={10}
      className="mt-1 flex-row items-center self-start active:opacity-70"
      accessibilityRole="button"
      accessibilityLabel="Report this answer"
    >
      <Feather name="flag" size={12} color={Colors[theme].mutedText} />
      <ThemedText
        className="ml-1 text-xs"
        style={{ color: Colors[theme].mutedText }}
      >
        Report
      </ThemedText>
    </Pressable>
  );
}
