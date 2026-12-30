import { getTodayString } from "@/lib/dateUtils";
import type { SetType } from "@/lib/setTypes";
import { SET_UNITS, type Measure } from "@/lib/setValues";
import {
  MAX_EXERCISE_NAME_LENGTH,
  MIN_EXERCISE_NAME_LENGTH,
  SetSchema,
  type ExerciseLogSchema,
} from "@/types/types";
import type { z } from "zod";

export type ExerciseLog = z.infer<typeof ExerciseLogSchema>;
export type LoggedSet = ExerciseLog["sets"][number];

/** One set of a form, whose fields hold text. */
export interface SetValues {
  setType: SetType;
  value: string;
  reps: string;
}

const isMeasure = (measure: unknown): measure is Measure =>
  typeof measure === "string" && Object.hasOwn(SET_UNITS, measure);

/** The one unit of an exercise's sets, which is kg when they do not say. */
export function measureOf(sets: readonly { measure?: string }[]): Measure {
  const measure = sets[0]?.measure;
  return isMeasure(measure) ? measure : "kg";
}

/** The sets of a form as they are saved, all in one unit. */
export const toLoggedSets = (
  sets: readonly SetValues[],
  measure: Measure,
): LoggedSet[] =>
  sets.map(({ setType, value, reps }) =>
    measure === "kg" || measure === "lbs"
      ? { measure, setType, value, reps }
      : {
          measure,
          // The form offers only these types for such a unit.
          setType: setType as Exclude<SetType, "drop" | "failedpr">,
          value,
        },
  );

/** Names are saved in lower case, so the same exercise is always found. */
export const toStoredName = (title: string): string =>
  title.trim().toLowerCase();

/** Whether an exercise saved with this name can be read back. */
export function isValidExerciseName(title: string): boolean {
  const { length } = toStoredName(title);
  return (
    length >= MIN_EXERCISE_NAME_LENGTH && length <= MAX_EXERCISE_NAME_LENGTH
  );
}

/** What a form shows below a name it cannot save, or undefined for a good one. */
export function exerciseNameError(
  title: string,
  missingError: string,
): string | undefined {
  if (isValidExerciseName(title)) return undefined;
  const { length } = toStoredName(title);
  if (length === 0) return missingError;
  return length < MIN_EXERCISE_NAME_LENGTH
    ? `Use at least ${MIN_EXERCISE_NAME_LENGTH} letters`
    : `Use at most ${MAX_EXERCISE_NAME_LENGTH} letters`;
}

/** What saving the form today stores. */
export const toExerciseLog = (
  title: string,
  sets: readonly SetValues[],
  measure: Measure,
): ExerciseLog => ({
  date: getTodayString(),
  activity: toStoredName(title),
  sets: toLoggedSets(sets, measure),
});

/**
 * The sets an exercise card passes on when it is copied, as JSON. A link can
 * hold anything, so what is not a set is left out.
 */
export function parseCopiedSets(param: string | undefined): LoggedSet[] {
  if (!param) return [];
  try {
    const parsed: unknown = JSON.parse(param);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry) => {
      const result = SetSchema.safeParse(entry);
      return result.success ? [result.data] : [];
    });
  } catch {
    return [];
  }
}
