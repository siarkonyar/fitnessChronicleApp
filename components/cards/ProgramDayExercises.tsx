import { IconButton } from "@/components/ui/IconButton";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { SlideOpen } from "@/components/ui/SlideOpen";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useSlidingRows } from "@/hooks/useSlidingRows";
import type { FormExercise, ProgramExercise } from "@/lib/programForm";
import { getSetType, numberNormalSets } from "@/lib/setTypes";
import { formatReps } from "@/lib/setValues";
import { toTitleCase } from "@/lib/utils";
import React from "react";
import { View } from "react-native";

/** Shown for a set without reps, such as one the coach gave a time. */
const MISSING = "?";

interface SetLineProps {
  set: ProgramExercise["sets"][number];
  /** The number a normal set shows. */
  number: number;
}

/** One set: a small square mark in the colour of its type, and its reps. */
function SetLine({ set, number }: SetLineProps) {
  const theme = useColorScheme() ?? "light";
  const { mark, name, color } = getSetType(set.setType);
  const tone = Colors[theme][color ?? "mutedText"];
  const count = "reps" in set ? formatReps(set.reps ?? "") : "";
  const reps = `${count || MISSING} reps`;

  return (
    <View
      testID="program-form-set"
      accessible
      // Letters such as "FPR" are read out as the type's name.
      accessibilityLabel={`${mark ? name : number}, ${reps}`}
      className="flex-row items-center gap-[8px]"
    >
      <View
        testID="program-form-set-mark"
        className="min-w-[28px] h-[20px] px-[3px] rounded-[4px] items-center justify-center"
        style={{ backgroundColor: `${tone}22` }}
      >
        <SkeletonText
          className="text-sm leading-[20px] font-semibold"
          style={{ color: tone }}
          // The mark has a fixed size, like the ones on other cards.
          maxFontSizeMultiplier={1}
        >
          {mark || number}
        </SkeletonText>
      </View>
      <SkeletonText
        className="shrink text-sm leading-[20px]"
        style={{ color: Colors[theme].text }}
      >
        {reps}
      </SkeletonText>
    </View>
  );
}

interface ExerciseProps {
  exercise: ProgramExercise;
  onEdit: () => void;
  onRemove: () => void;
}

function Exercise({ exercise, onEdit, onRemove }: ExerciseProps) {
  const theme = useColorScheme() ?? "light";
  const { highlight, text } = Colors[theme];
  const name = toTitleCase(exercise.activity);
  const numbers = numberNormalSets(exercise.sets);

  return (
    <View className="pt-[4px] pb-[14px]">
      <View className="min-h-[44px] flex-row items-center">
        <View
          className="flex-1 pl-[8px] border-l-[2px]"
          style={{ borderLeftColor: highlight }}
        >
          <SkeletonText
            accessibilityRole="header"
            className="text-base font-bold tracking-[1.6px] uppercase"
            style={{ color: text }}
          >
            {exercise.activity}
          </SkeletonText>
        </View>
        <IconButton
          icon="edit"
          accessibilityLabel={`Edit ${name}`}
          onPress={onEdit}
        />
        <IconButton
          icon="delete"
          accessibilityLabel={`Delete ${name}`}
          className="-mr-[13px]"
          onPress={onRemove}
        />
      </View>
      <View className="gap-[4px] pl-[4px]">
        {exercise.sets.map((set, index) => (
          <SetLine key={index} set={set} number={numbers[index]} />
        ))}
      </View>
    </View>
  );
}

export interface ProgramDayExercisesProps {
  /** Must stay the same array until something in it changes. */
  exercises: readonly FormExercise[];
  onEdit: (exerciseId: number) => void;
  onRemove: (exerciseId: number) => void;
}

/** The exercises of a day in the program form, with their sets. */
export default function ProgramDayExercises({
  exercises,
  onEdit,
  onRemove,
}: ProgramDayExercisesProps) {
  const { rows, dropRow } = useSlidingRows(exercises);

  return (
    <View testID="program-form-exercises" className="px-[14px]">
      {/* Room above the list, which comes and goes with its exercises. */}
      <SlideOpen open={exercises.length > 0}>
        <View testID="program-form-exercises-room" className="h-[4px]" />
      </SlideOpen>
      {rows.map(({ item: { id, exercise }, isNew, isLeaving }) => (
        <SlideOpen
          key={id}
          open={!isLeaving}
          appear={isNew}
          onClosed={() => dropRow(id)}
        >
          <Exercise
            exercise={exercise}
            onEdit={() => onEdit(id)}
            onRemove={() => onRemove(id)}
          />
        </SlideOpen>
      ))}
    </View>
  );
}
