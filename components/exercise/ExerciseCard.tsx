import ExerciseCardHead, {
  COPY_LABEL,
} from "@/components/exercise/ExerciseCardHead";
import ExerciseSetRow from "@/components/exercise/ExerciseSetRow";
import { useExerciseDeletion } from "@/components/exercise/useExerciseDeletion";
import { useHairlineColor } from "@/components/exercise/useHairlineColor";
import { useIsSkeleton } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { numberNormalSets } from "@/lib/setTypes";
import { toTitleCase } from "@/lib/utils";
import type { ExerciseLogWithIdSchema } from "@/types/types";
import { router } from "expo-router";
import React from "react";
import { Pressable, View } from "react-native";
import type { z } from "zod";

export interface ExerciseCardProps {
  exercise: z.infer<typeof ExerciseLogWithIdSchema>;
  /** The whole card copies the exercise into Log Exercise. */
  copyable?: boolean;
  editable?: boolean;
  deletable?: boolean;
  /** Set for a log saved on the device; called after it is deleted. */
  offline?: () => void;
}

/** One logged or planned exercise with its sets. */
export default function ExerciseCard({
  exercise,
  copyable,
  editable,
  deletable,
  offline,
}: ExerciseCardProps) {
  const theme = useColorScheme() ?? "light";
  const isSkeleton = useIsSkeleton();
  const handleDeletion = useExerciseDeletion(exercise, offline);
  const palette = Colors[theme];
  const line = useHairlineColor();
  const hasButtons = Boolean(editable || deletable);
  const numbers = numberNormalSets(exercise.sets);
  const notes = exercise.notes?.trim();
  const title = toTitleCase(exercise.activity);

  const handleCopy = () => {
    router.push({
      pathname: "/(screens)/logExercise",
      params: {
        copyActivity: exercise.activity,
        copySets: JSON.stringify(exercise.sets),
      },
    });
  };

  const handleEdit = () => {
    router.push({
      pathname: "/(screens)/editExercise",
      params: { exerciseId: exercise.id },
    });
  };

  const content = (
    <>
      <ExerciseCardHead
        title={title}
        copyable={copyable}
        onCopy={hasButtons ? handleCopy : undefined}
        onEdit={editable ? handleEdit : undefined}
        onDelete={deletable ? handleDeletion : undefined}
      />

      <View className="pt-[4px]">
        {exercise.sets.map((set, index) => (
          <ExerciseSetRow key={index} set={set} number={numbers[index]} />
        ))}
      </View>

      {notes ? (
        <View
          testID="exercise-notes"
          className="border-t pt-[12px] pb-[4px]"
          style={{ borderTopColor: line }}
        >
          <SkeletonText
            className="text-sm leading-[20px]"
            style={{ color: palette.mutedText }}
          >
            {notes}
          </SkeletonText>
        </View>
      ) : null}
    </>
  );

  const surface = {
    testID: "exercise-card",
    className:
      "w-full mb-[12px] rounded-[24px] border px-[20px] pt-[12px] pb-[14px]",
    style: { backgroundColor: palette.cardBackground, borderColor: line },
  };

  if (!copyable) return <View {...surface}>{content}</View>;

  return (
    <Pressable
      {...surface}
      className={`${surface.className} active:opacity-70`}
      accessible={!hasButtons}
      accessibilityRole={hasButtons ? undefined : "button"}
      accessibilityLabel={hasButtons ? undefined : COPY_LABEL}
      // The label replaces what is on the card, so say which exercise it is.
      accessibilityValue={hasButtons ? undefined : { text: title }}
      onPress={handleCopy}
      disabled={isSkeleton}
    >
      {content}
    </Pressable>
  );
}
