import { ThemedText } from "@/components/ThemedText";
import { faintFillColor } from "@/components/ui/textTints";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useTrainedDates } from "@/hooks/useTrainingDays";
import { describeRange } from "@/lib/ai/coachProgress";
import { trainingTicks, type DateRange } from "@/lib/ai/readDays";
import { getTodayString } from "@/lib/dateUtils";
import React from "react";
import { View } from "react-native";

/** Above a reply: the days the coach read for it, orange where the user trained. */
export function ReadDaysStrip({ range }: { range: DateRange }) {
  const theme = useColorScheme() ?? "light";
  const ticks = trainingTicks(range, useTrainedDates(range));
  const dates = describeRange(range.startDate, range.endDate, getTodayString());

  return (
    <View
      accessible
      accessibilityLabel={`From your workouts, ${dates}`}
      className="min-h-[28px] flex-row items-center gap-[12px]"
    >
      {ticks?.includes(true) && (
        <View className="flex-1 flex-row gap-[3px]">
          {ticks.map((isTrained, index) => (
            <View
              key={index}
              className="h-[16px] flex-1 rounded-[2px]"
              style={{
                backgroundColor: isTrained
                  ? Colors[theme].highlight
                  : faintFillColor(theme),
              }}
            />
          ))}
        </View>
      )}
      <ThemedText
        className="text-[13px] leading-[16px] font-semibold"
        style={{ color: Colors[theme].mutedText }}
      >
        {dates}
      </ThemedText>
    </View>
  );
}
