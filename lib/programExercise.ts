import { toStoredName } from "@/lib/exerciseForm";
import type { ProgramExercise } from "@/lib/programForm";
import type { SetType } from "@/lib/setTypes";

export type WeightUnit = "kg" | "lbs";

/** Saved for a set whose reps were left empty. */
export const DEFAULT_REPS = "1";

/** Nothing was filled in. The number field turns to 0 when it is left empty. */
export const hasNoReps = (reps: string): boolean => /^0*$/.test(reps);

interface SetValues {
  setType: SetType;
  value: string;
  reps: string;
}

/** What the exercise sheet saves: sets with reps, and never a weight. */
export const toProgramExercise = (
  title: string,
  sets: readonly SetValues[],
  measure: WeightUnit,
): ProgramExercise => ({
  activity: toStoredName(title),
  sets: sets.map(({ setType, reps }) => ({
    measure,
    setType,
    reps: hasNoReps(reps) ? DEFAULT_REPS : reps,
  })),
});

/** The weight unit an exercise was saved with, or null if it has none. */
export function weightUnitOf(
  exercise: ProgramExercise | undefined,
): WeightUnit | null {
  const measure = exercise?.sets[0]?.measure;
  return measure === "kg" || measure === "lbs" ? measure : null;
}
