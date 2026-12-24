import { SkeletonText } from "@/components/ui/SkeletonText";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { TouchableOpacity, View } from "react-native";

interface CalendarDayCellProps {
  day: number;
  /** The emoji or letter of the label assigned to this day. */
  label?: string;
  /** Something was logged on this day. */
  isMarked: boolean;
  isToday: boolean;
  isSelected: boolean;
  /** Belongs to the month before or after the visible one. */
  isOutsideMonth: boolean;
  onPress: () => void;
}

/** One day in the calendar grid. */
export default function CalendarDayCell({
  day,
  label,
  isMarked,
  isToday,
  isSelected,
  isOutsideMonth,
  onPress,
}: CalendarDayCellProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();

  const textColor = () => {
    if (isOutsideMonth) return Colors[theme].mutedText;
    if (isMarked) return Colors[theme].cardBackground;
    return isToday ? Colors[theme].highlight : Colors[theme].text;
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={block !== null}
      className="items-center justify-center h-11 w-11"
      style={{
        borderRadius: 8,
        borderWidth: isSelected ? 4 : 0,
        borderColor:
          isSelected && !block ? Colors[theme].separator : "transparent",
      }}
    >
      <View
        className="items-center justify-center h-9 w-9"
        style={[
          {
            backgroundColor: isMarked
              ? Colors[theme].calendarMarker
              : "transparent",
            borderRadius: 6,
          },
          block,
        ]}
      >
        <SkeletonText style={{ color: textColor(), fontSize: label ? 20 : 16 }}>
          {label || day}
        </SkeletonText>
        {isToday && (
          <View
            style={[
              {
                width: 4,
                height: 4,
                borderRadius: 2,
                backgroundColor: isMarked
                  ? Colors[theme].background
                  : Colors[theme].calendarMarker,
                marginTop: 1,
              },
              block,
            ]}
          />
        )}
      </View>
    </TouchableOpacity>
  );
}
