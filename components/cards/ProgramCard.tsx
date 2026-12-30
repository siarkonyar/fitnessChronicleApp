import ProgramDayTile from "@/components/cards/ProgramDayTile";
import ProgramDetailsModal from "@/components/modals/ProgramDetailsModal";
import { IconButton } from "@/components/ui/IconButton";
import { darkHeadColor } from "@/components/ui/rowSurface";
import { useIsSkeleton, useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { describeProgramDay } from "@/lib/programDays";
import type { ProgramWithIdSchema } from "@/types/types";
import { useBottomSheetModal, type BottomSheetModal } from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import React, { useRef } from "react";
import { Pressable, View } from "react-native";
import type { z } from "zod";

type Program = z.infer<typeof ProgramWithIdSchema>;

const DAYS_PER_ROW = 7;
const COLUMNS = Array.from({ length: DAYS_PER_ROW }, (_, column) => column);

const FACE_CLASS_NAME = "flex-1 min-h-[44px] flex-row items-center pl-[4px]";
const INNER_CLASS_NAME = "px-[12px] py-[14px] rounded-[26px]";

/** Dark in both themes, and orange for the program the user follows. */
function headColor(theme: "light" | "dark", isActive: boolean): string {
  return isActive ? Colors[theme].highlight : darkHeadColor(theme);
}

interface HeadProps {
  name: string;
  isActive: boolean;
  onChoose?: () => void;
  onEdit: () => void;
}

function Head({ name, isActive, onChoose, onEdit }: HeadProps) {
  const isSkeleton = useIsSkeleton();
  const white = Colors.light.cardBackground;
  const title = (
    <SkeletonText
      className="flex-1 text-[22px] leading-[28px] font-bold tracking-[-0.66px]"
      style={{ color: white }}
      // Otherwise only the colour says so.
      accessibilityLabel={isActive ? `${name}, current program` : undefined}
    >
      {name}
    </SkeletonText>
  );

  return (
    <View className="flex-row items-center py-[10px] pl-[12px] pr-[4px]">
      {onChoose ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityState={{ selected: isActive }}
          disabled={isSkeleton}
          onPress={onChoose}
          className={`${FACE_CLASS_NAME} active:opacity-70`}
        >
          {title}
        </Pressable>
      ) : (
        <View className={FACE_CLASS_NAME}>{title}</View>
      )}
      {onChoose && (
        <IconButton
          icon={isActive ? "selected" : "select"}
          accessibilityLabel={`Select ${name}`}
          accessibilityState={{ selected: isActive }}
          color={white}
          onPress={onChoose}
        />
      )}
      <IconButton
        icon="edit"
        accessibilityLabel={`Edit ${name}`}
        color={white}
        onPress={onEdit}
      />
    </View>
  );
}

/** Half the gap between two tiles, so that their touch areas meet. */
const TILE_HIT_SLOP = 3;

interface DayTilesProps {
  days: Program["days"];
  currentDay?: number;
  /** Makes each day a button of its own. */
  onChooseDay?: (index: number) => void;
}

/** The days in rows of seven columns, which are equally wide in every row. */
function DayTiles({ days, currentDay, onChooseDay }: DayTilesProps) {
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

export interface ProgramCardProps {
  program: Program;
  /** The user follows this program. */
  isActive?: boolean;
  /** The index of the day the user is on, in the program they follow. */
  currentDay?: number;
  /** A tap on the head or its select icon. Without it there is neither. */
  onChoose?: (programId: string) => void;
  /** A tap on a day. The days then no longer open the program sheet. */
  onChooseDay?: (index: number) => void;
}

/**
 * A program: its name, a pencil and its days, which open the program sheet or,
 * with `onChooseDay`, are there to choose from.
 */
export default function ProgramCard({
  program,
  isActive = false,
  currentDay,
  onChoose,
  onChooseDay,
}: ProgramCardProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const { dismissAll } = useBottomSheetModal();
  const detailsRef = useRef<BottomSheetModal>(null);
  // The program may have lost days since the user got to this one.
  const hasCurrentDay =
    isActive && currentDay !== undefined && currentDay < program.days.length;
  const shownDay = hasCurrentDay ? currentDay : undefined;
  const surface = { backgroundColor: Colors[theme].cardBackground };

  const openEditor = () => {
    dismissAll();
    router.push({
      pathname: "/(screens)/editProgram",
      params: { program: JSON.stringify(program) },
    });
  };

  return (
    <View
      testID="program-card"
      className="px-[2px] pb-[2px] rounded-[28px]"
      style={[{ backgroundColor: headColor(theme, isActive) }, block]}
    >
      <Head
        name={program.name}
        isActive={isActive}
        onChoose={onChoose && (() => onChoose(program.id))}
        onEdit={openEditor}
      />
      {program.days.length > 0 && onChooseDay ? (
        <View className={INNER_CLASS_NAME} style={surface}>
          <DayTiles
            days={program.days}
            currentDay={shownDay}
            onChooseDay={onChooseDay}
          />
        </View>
      ) : program.days.length > 0 ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${program.name} details`}
            // The label stands in for the tiles, so this reads them out.
            accessibilityValue={{
              text: program.days
                .map((day, index) =>
                  describeProgramDay(day, index, index === shownDay),
                )
                .join(". "),
            }}
            disabled={block !== null}
            onPress={() => detailsRef.current?.present()}
            className={`${INNER_CLASS_NAME} active:opacity-70`}
            style={surface}
          >
            <DayTiles days={program.days} currentDay={shownDay} />
          </Pressable>
          <ProgramDetailsModal
            ref={detailsRef}
            program={program}
            currentDay={shownDay}
            onEdit={openEditor}
          />
        </>
      ) : (
        <View className={INNER_CLASS_NAME} style={surface}>
          <SkeletonText
            className="text-base"
            style={{ color: Colors[theme].mutedText }}
          >
            No days yet
          </SkeletonText>
        </View>
      )}
    </View>
  );
}
