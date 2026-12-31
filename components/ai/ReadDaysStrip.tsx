import { ThemedText } from "@/components/ThemedText";
import { faintFillColor } from "@/components/ui/textTints";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useTrainedDates } from "@/hooks/useTrainingDays";
import { describeRange } from "@/lib/ai/coachProgress";
import { datesOf, stripRangeOf, type DateRange } from "@/lib/ai/readDays";
import { getTodayString } from "@/lib/dateUtils";
import React, { useState } from "react";
import { View } from "react-native";

const BAR_WIDTH = 7;
const BAR_GAP = 3;

interface ReadDaysStripProps {
  /** The dates the coach searched. */
  range: DateRange;
  /** Names those dates beside the bars, while the coach is still answering. */
  showsDates: boolean;
}

/**
 * Above a reply that is based on workouts: one row of days up to the end of the
 * search, orange where the user trained. It has as many bars as fit, so it fills
 * the row once the dates are gone. Nothing when there was no training.
 */
export function ReadDaysStrip({ range, showsDates }: ReadDaysStripProps) {
  const theme = useColorScheme() ?? "light";
  const [width, setWidth] = useState(0);
  const today = getTodayString();
  const strip = stripRangeOf(range, today);
  const trainedDates = useTrainedDates(strip);
  const dates = datesOf(strip);
  if (!dates.some((date) => trainedDates.has(date))) return null;

  const count = Math.floor((width + BAR_GAP) / (BAR_WIDTH + BAR_GAP));
  const label = describeRange(range.startDate, range.endDate, today);

  return (
    <View
      accessible
      accessibilityLabel={
        showsDates ? `Your training days, ${label}` : "Your training days"
      }
      className="mb-[8px] min-h-[28px] flex-row items-center gap-[12px]"
    >
      <View
        testID="training-bars"
        className="h-[16px] flex-1 flex-row"
        style={{ gap: BAR_GAP }}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      >
        {dates.slice(Math.max(0, dates.length - count)).map((date) => (
          <View
            key={date}
            // Takes a share of what is left over, so the row ends at the edge.
            className="flex-1 rounded-[2px]"
            style={{
              backgroundColor: trainedDates.has(date)
                ? Colors[theme].highlight
                : faintFillColor(theme),
            }}
          />
        ))}
      </View>
      {showsDates && (
        <ThemedText
          className="text-[13px] leading-[16px] font-semibold"
          style={{ color: Colors[theme].mutedText }}
        >
          {label}
        </ThemedText>
      )}
    </View>
  );
}
