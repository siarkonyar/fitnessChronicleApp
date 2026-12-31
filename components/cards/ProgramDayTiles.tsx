import ProgramDayTile from "@/components/cards/ProgramDayTile";
import { useIsSkeleton } from "@/components/ui/SkeletonScope";
import { describeProgramDay } from "@/lib/programDays";
import type { ProgramSchema } from "@/types/types";
import React from "react";
import { Pressable, View } from "react-native";
import type { z } from "zod";

type Program = z.infer<typeof ProgramSchema>;

export const DAYS_PER_ROW = 7;
const COLUMNS = Array.from({ length: DAYS_PER_ROW }, (_, column) => column);

/** Half the gap between two tiles, so that their touch areas meet. */
const TILE_HIT_SLOP = 3;

export interface ProgramDayTilesProps {
  days: Program["days"];
  currentDay?: number;
  /** Makes each day a button of its own. */
  onChooseDay?: (index: number) => void;
}

/** The days in rows of seven columns, which are equally wide in every row. */
export function ProgramDayTiles({ days, currentDay, onChooseDay }: ProgramDayTilesProps) {
  const isSkeleton = useIsSkeleton();
  const rowStarts = days
    .map((_, index) => index)
    .filter((index) => index % DAYS_PER_ROW === 0);

  return (
    <View className="gap-[6px]">
      {rowStarts.map((start) => (
        <View
          key={start}
          testID="program-day-row"
          className="flex-row gap-[6px]"
        >
          {COLUMNS.map((column) => {
            const index = start + column;
            if (index >= days.length) {
              return <View key={column} className="flex-1" />;
            }

            const day = days[index];
            const isCurrent = index === currentDay;
            const tile = (
              <ProgramDayTile
                number={index + 1}
                day={day}
                isCurrent={isCurrent}
              />
            );
            return onChooseDay ? (
              <Pressable
                key={column}
                accessibilityRole="button"
                accessibilityLabel={describeProgramDay(day, index, isCurrent)}
                accessibilityState={{ selected: isCurrent }}
                disabled={isSkeleton}
                hitSlop={TILE_HIT_SLOP}
                onPress={() => onChooseDay(index)}
                className="flex-1 active:opacity-70"
              >
                {tile}
              </Pressable>
            ) : (
              <View key={column} className="flex-1">
                {tile}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
