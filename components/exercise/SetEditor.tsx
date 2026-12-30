import SetCard from "@/components/exercise/SetCard";
import SetTypeSheet from "@/components/exercise/SetTypeSheet";
import { AddRow } from "@/components/ui/AddRow";
import { SlideOpen } from "@/components/ui/SlideOpen";
import type { ExerciseSets } from "@/hooks/useExerciseSets";
import { useSetRows } from "@/hooks/useSetRows";
import type { SetType } from "@/lib/setTypes";
import type { Measure } from "@/lib/setValues";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import React, { useRef } from "react";
import { Keyboard, View } from "react-native";

export interface SetEditorProps {
  /** The sets and their actions, from useExerciseSets. */
  form: ExerciseSets;
  /** The unit of every set. Reps are left out for time, distance and steps. */
  measure: Measure;
  /** Edit reps alone, without a value, as in a program. */
  repsOnly?: boolean;
}

/**
 * The sets of an exercise form: a row for each, one of them open for editing,
 * and "Add set" below. Works on a page and inside a sheet or modal.
 */
export default function SetEditor({
  form,
  measure,
  repsOnly = false,
}: SetEditorProps) {
  const typeSheet = useRef<BottomSheetModal>(null);
  const { rows, dropRow } = useSetRows(form.sets, form.openId);
  const openSet = form.sets.find((set) => set.id === form.openId);

  const openTypeSheet = () => {
    Keyboard.dismiss();
    typeSheet.current?.present();
  };

  const chooseType = (setType: SetType) => {
    if (openSet) form.updateSet(openSet.id, { setType });
    typeSheet.current?.dismiss();
  };

  return (
    <View>
      {rows.map(({ set, number, isOpen, isLeaving }) => (
        // Loaded sets are just there. A new or copied set mounts open, and
        // slides in; a removed one slides shut.
        <SlideOpen
          key={set.id}
          open={!isLeaving}
          appear={isOpen}
          onClosed={() => dropRow(set.id)}
        >
          <SetCard
            set={set}
            number={number}
            measure={measure}
            repType={form.repType}
            repsOnly={repsOnly}
            isOpen={isOpen}
            onOpen={() => form.openSet(set.id)}
            onChange={(patch) => form.updateSet(set.id, patch)}
            onChooseType={openTypeSheet}
            onCopy={() => form.copySet(set.id)}
            onRemove={() => form.removeSet(set.id)}
          />
        </SlideOpen>
      ))}
      <AddRow label="Add set" onPress={form.addSet} />
      <SetTypeSheet
        ref={typeSheet}
        measure={measure}
        value={openSet?.setType ?? "normal"}
        onChange={chooseType}
      />
    </View>
  );
}
