import { ThemedText } from "@/components/ThemedText";
import { faintFillColor } from "@/components/ui/textTints";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useTrainedDates } from "@/hooks/useTrainingDays";
import { describeRange } from "@/lib/ai/coachProgress";
import { datesOf, STRIP_DAYS, stripRangeOf, type DateRange } from "@/lib/ai/readDays";
import { getTodayString } from "@/lib/dateUtils";
import React from "react";
import { View } from "react-native";

/**
 * Above a reply that is based on workouts: the last 30 days of what the coach
 * read, orange where the user trained. Nothing when there was no training.
 */
export function ReadDaysStrip({ range }: { range: DateRange }) {
  const theme = useColorScheme() ?? "light";
  const today = getTodayString();
  const strip = stripRangeOf(range, today);
  const trainedDates = useTrainedDates(strip);
  const dates = datesOf(strip);
  if (!dates.some((date) => trainedDates.has(date))) return null;

  const label =
    strip.endDate === today
      ? `Last ${STRIP_DAYS} days`
      : describeRange(strip.startDate, strip.endDate, today);

  return (
    <View
      accessible
      accessibilityLabel={`Your training days, ${label}`}
      className="mb-[8px] min-h-[28px] flex-row items-center gap-[12px]"
    >
      <View className="flex-1 flex-row gap-[3px]">
        {dates.map((date) => (
          <View
            key={date}
            className="h-[16px] flex-1 rounded-[2px]"
            style={{
              backgroundColor: trainedDates.has(date)
                ? Colors[theme].highlight
                : faintFillColor(theme),
            }}
          />
        ))}
      </View>
      <ThemedText
        className="text-[13px] leading-[16px] font-semibold"
        style={{ color: Colors[theme].mutedText }}
      >
        {label}
      </ThemedText>
    </View>
  );
}
