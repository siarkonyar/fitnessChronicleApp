import type { SetValues } from "@/lib/exerciseForm";
import { toStoredName } from "@/lib/exerciseNames";
import type { ProgramExercise } from "@/lib/programForm";
import type { WeightUnit } from "@/lib/setValues";

/** Saved for a set whose reps were left empty. */
export const DEFAULT_REPS = "1";

/** Nothing was filled in. The number field turns to 0 when it is left empty. */
export const hasNoReps = (reps: string): boolean => /^0*$/.test(reps);

/**
 * What an edited exercise keeps although the form does not show it. The notes
 * are about the exercise they were written for, so a new name drops them.
 */
function keptFields(original: ProgramExercise, activity: string) {
  if (toStoredName(original.activity) === activity) return original;
  const { notes, ...kept } = original;
  return kept;
}

/**
 * What the exercise sheet saves: sets with reps, and never a weight.
 *
 * @param original The exercise that was edited, if it is not a new one.
 */
export const toProgramExercise = (
  title: string,
  sets: readonly SetValues[],
  measure: WeightUnit,
  original?: ProgramExercise,
): ProgramExercise => {
  const activity = toStoredName(title);
  return {
    ...(original && keptFields(original, activity)),
    activity,
    sets: sets.map(({ setType, reps }) => ({
      measure,
      setType,
      reps: hasNoReps(reps) ? DEFAULT_REPS : reps,
    })),
  };
};

/** The weight unit an exercise was saved with, or null if it has none. */
export function weightUnitOf(
  exercise: ProgramExercise | undefined,
): WeightUnit | null {
  const measure = exercise?.sets[0]?.measure;
  return measure === "kg" || measure === "lbs" ? measure : null;
}
