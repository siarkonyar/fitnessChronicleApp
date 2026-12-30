import { Button } from "@/components/Button";
import AssignLabelButton from "@/components/calendar/AssignLabelButton";
import ProgramDayExercises from "@/components/cards/ProgramDayExercises";
import ChooseLabelSheet from "@/components/lists/ChooseLabelSheet";
import AddProgramExerciseModal from "@/components/modals/AddProgramExerciseModal";
import { CalendarIcon } from "@/components/ui/CalendarIcon";
import { HeadPill } from "@/components/ui/HeadPill";
import { IconButton } from "@/components/ui/IconButton";
import { darkHeadColor } from "@/components/ui/rowSurface";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { SlideOpen } from "@/components/ui/SlideOpen";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { SavedLabel } from "@/hooks/useLabelRows";
import type {
  FormDay,
  FormExercise,
  ProgramExercise,
} from "@/lib/programForm";
import { findOwnLabel } from "@/lib/programLabels";
import { labelsQuery } from "@/lib/queries/label";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useQuery } from "@tanstack/react-query";
import React, { useRef, useState } from "react";
import { Keyboard, View } from "react-native";

const NO_EXERCISES: readonly FormExercise[] = [];

export interface AddProgramDayCardProps {
  /** Counts from 1. */
  number: number;
  day: FormDay;
  onChooseLabel: (label: SavedLabel) => void;
  onToggleRest: () => void;
  /** Replaces an exercise, or adds one when the id is null. */
  onSaveExercise: (exerciseId: number | null, exercise: ProgramExercise) => void;
  onRemoveExercise: (exerciseId: number) => void;
  onDelete: () => void;
}

function Head({
  number,
  onDelete,
}: Pick<AddProgramDayCardProps, "number" | "onDelete">) {
  const white = Colors.light.cardBackground;

  return (
    <View className="min-h-[44px] flex-row items-center py-[4px] pr-[4px] pl-[16px]">
      <SkeletonText
        accessibilityRole="header"
        className="flex-1 text-[22px] leading-[28px] font-bold tracking-[-0.66px]"
        style={{ color: white }}
      >
        {`Day ${number}`}
      </SkeletonText>
      <IconButton
        icon="delete"
        accessibilityLabel={`Delete day ${number}`}
        color={white}
        onPress={onDelete}
      />
    </View>
  );
}

/** The day's label or rest, and the sheet where either is chosen. */
function DayLabel({
  number,
  day: { day },
  onChooseLabel,
  onToggleRest,
}: Pick<
  AddProgramDayCardProps,
  "number" | "day" | "onChooseLabel" | "onToggleRest"
>) {
  const sheet = useRef<BottomSheetModal>(null);
  // The sheet takes taps until it has slid away, but only the first one counts.
  const hasChosen = useRef(false);
  // Only follows the cache: the sheet loads the labels once it opens.
  const { data: labels = [] } = useQuery({ ...labelsQuery(), enabled: false });
  const ownLabel = day.isRestDay ? undefined : findOwnLabel(day.label, labels);

  const openSheet = () => {
    Keyboard.dismiss();
    hasChosen.current = false;
    sheet.current?.present();
  };

  const choose = (change: () => void) => {
    if (hasChosen.current) return;
    hasChosen.current = true;
    change();
    sheet.current?.dismiss();
  };

  return (
    <>
      <AssignLabelButton
        label={day.label ?? null}
        isRestDay={day.isRestDay}
        icon={<CalendarIcon top="DAY" number={number} on="row" />}
        text="Assign label"
        onCard
        isFullWidth
        onPress={openSheet}
      />
      <ChooseLabelSheet
        ref={sheet}
        title="Choose label"
        icon={<CalendarIcon top="DAY" number={number} on="head" />}
        headRight={
          <HeadPill
            isChecked={day.isRestDay}
            onPress={() => choose(onToggleRest)}
          >
            Rest day
          </HeadPill>
        }
        chosenId={ownLabel?.id}
        onChoose={(label) => choose(() => onChooseLabel(label))}
      />
    </>
  );
}

/** One day of the program form: its label or rest, and its exercises. */
export default function AddProgramDayCard({
  number,
  day,
  onChooseLabel,
  onToggleRest,
  onSaveExercise,
  onRemoveExercise,
  onDelete,
}: AddProgramDayCardProps) {
  const theme = useColorScheme() ?? "light";
  // Stays on its exercise while the sheet slides away.
  const [sheet, setSheet] = useState<{
    isOpen: boolean;
    exerciseId: number | null;
  }>({ isOpen: false, exerciseId: null });
  const exercises = day.exercises ?? NO_EXERCISES;

  const openExercise = (exerciseId: number | null) => {
    Keyboard.dismiss();
    setSheet({ isOpen: true, exerciseId });
  };

  return (
    <View
      testID="program-form-day"
      className="px-[2px] pb-[2px] rounded-[28px]"
      style={{ backgroundColor: darkHeadColor(theme) }}
    >
      <Head number={number} onDelete={onDelete} />
      <View
        className="p-[8px] rounded-[26px]"
        style={{ backgroundColor: Colors[theme].cardBackground }}
      >
        <DayLabel
          number={number}
          day={day}
          onChooseLabel={onChooseLabel}
          onToggleRest={onToggleRest}
        />
        <SlideOpen open={!day.day.isRestDay}>
          <ProgramDayExercises
            exercises={exercises}
            onEdit={openExercise}
            onRemove={onRemoveExercise}
          />
          <Button
            accessibilityRole="button"
            className="mt-[8px]"
            onPress={() => openExercise(null)}
          >
            Add exercise
          </Button>
        </SlideOpen>
      </View>

      <AddProgramExerciseModal
        visible={sheet.isOpen}
        dayNumber={number}
        initialExercise={
          exercises.find(({ id }) => id === sheet.exerciseId)?.exercise
        }
        onClose={() => setSheet((shown) => ({ ...shown, isOpen: false }))}
        onSave={(exercise) => onSaveExercise(sheet.exerciseId, exercise)}
      />
    </View>
  );
}
