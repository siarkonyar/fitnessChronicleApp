import {
  toFormValues,
  useExerciseSets,
  type ExerciseSets,
} from "@/hooks/useExerciseSets";
import { getDefaultMeasurement } from "@/lib/offlineStorage";
import {
  DEFAULT_REPS,
  hasNoReps,
  toProgramExercise,
  weightUnitOf,
} from "@/lib/programExercise";
import type { ProgramExercise } from "@/lib/programForm";
import type { WeightUnit } from "@/lib/setValues";
import { toTitleCase } from "@/lib/utils";
import { useEffect, useState } from "react";

export interface ProgramExerciseForm {
  title: string;
  setTitle: (title: string) => void;
  sets: ExerciseSets;
  /** Saved with the sets, but not shown: a program has no weights. */
  measure: WeightUnit;
  /** It started from an exercise of the program. */
  isEditing: boolean;
  /** Whether saving would change that exercise. Always true for a new one. */
  hasChanged: boolean;
  /** What saving the form stores. */
  exercise: ProgramExercise;
}

/**
 * The form behind the exercise sheet of a program day.
 *
 * @param initial The exercise to edit; later changes to it are ignored.
 */
export function useProgramExerciseForm(
  initial?: ProgramExercise,
): ProgramExerciseForm {
  const [original] = useState(initial);
  const [title, setTitle] = useState(() =>
    toTitleCase(original?.activity ?? ""),
  );
  const [defaultMeasure, setDefaultMeasure] = useState<WeightUnit>("kg");
  const sets = useExerciseSets(original?.sets);

  // A set left without reps shows what it is saved with. The open one is left
  // alone, because its 0 may be the start of a number.
  sets.sets
    .filter(({ id, reps }) => id !== sets.openId && hasNoReps(reps))
    .forEach(({ id }) => sets.updateSet(id, { reps: DEFAULT_REPS }));

  useEffect(() => {
    getDefaultMeasurement().then(setDefaultMeasure);
  }, []);

  const measure = weightUnitOf(original) ?? defaultMeasure;
  const exercise = toProgramExercise(title, sets.sets, measure, original);
  // Compared with what the form first showed, not with the original: a set
  // without reps opens with one rep, which is not a change by the user.
  const unchanged =
    original &&
    toProgramExercise(
      original.activity,
      original.sets.map(toFormValues),
      measure,
      original,
    );

  return {
    title,
    setTitle,
    sets,
    measure,
    isEditing: original !== undefined,
    hasChanged: JSON.stringify(exercise) !== JSON.stringify(unchanged),
    exercise,
  };
}
