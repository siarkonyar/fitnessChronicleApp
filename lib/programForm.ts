/**
 * The days of the open program form.
 *
 * Days and exercises get an id here, so a card, its sheets and its slide stay
 * with the same day when another one is removed. The ids are never saved.
 */
import type {
  LabelSchema,
  ProgramDaySchema,
  ProgramExerciseSchema,
} from "@/types/types";
import type { z } from "zod";

export type ProgramDay = z.infer<typeof ProgramDaySchema>;
export type ProgramExercise = z.infer<typeof ProgramExerciseSchema>;
type DayLabel = Pick<z.infer<typeof LabelSchema>, "label" | "description">;

export interface FormExercise {
  id: number;
  exercise: ProgramExercise;
}

export interface FormDay {
  id: number;
  /** Keeps its label while it is a rest day, in case it is turned back. */
  day: Omit<ProgramDay, "exercises">;
  /** Kept like the label. Missing for a day that never had any. */
  exercises?: readonly FormExercise[];
}

export interface FormDays {
  days: readonly FormDay[];
  nextId: number;
}

const NO_DAYS: FormDays = { days: [], nextId: 0 };

export const loadDays = (saved: readonly ProgramDay[]): FormDays =>
  saved.reduce<FormDays>(({ days, nextId }, { exercises, ...day }) => {
    const firstExerciseId = nextId + 1;
    const loaded = exercises && {
      exercises: exercises.map((exercise, index) => ({
        id: firstExerciseId + index,
        exercise,
      })),
    };
    return {
      days: [...days, { id: nextId, day, ...loaded }],
      nextId: firstExerciseId + (exercises?.length ?? 0),
    };
  }, NO_DAYS);

/** What a program stores. A rest day has neither a label nor exercises. */
export const toSavedDays = (days: readonly FormDay[]): ProgramDay[] =>
  days.map(({ day, exercises }) => {
    if (day.isRestDay) {
      const { label, ...restDay } = day;
      return restDay;
    }
    return exercises
      ? { ...day, exercises: exercises.map(({ exercise }) => exercise) }
      : day;
  });

const updateDay = (
  form: FormDays,
  dayId: number,
  change: (day: FormDay) => FormDay,
): FormDays => ({
  ...form,
  days: form.days.map((day) => (day.id === dayId ? change(day) : day)),
});

export const addDay = ({ days, nextId }: FormDays): FormDays => ({
  days: [...days, { id: nextId, day: { isRestDay: false } }],
  nextId: nextId + 1,
});

export const removeDay = (form: FormDays, dayId: number): FormDays => ({
  ...form,
  days: form.days.filter(({ id }) => id !== dayId),
});

/** Also turns a rest day into a workout day. */
export const chooseLabel = (
  form: FormDays,
  dayId: number,
  // Only these two belong on a program day, not the label's dates or id.
  { label, description }: DayLabel,
): FormDays =>
  updateDay(form, dayId, (current) => ({
    ...current,
    day: { ...current.day, isRestDay: false, label: { label, description } },
  }));

export const toggleRestDay = (form: FormDays, dayId: number): FormDays =>
  updateDay(form, dayId, (current) => ({
    ...current,
    day: { ...current.day, isRestDay: !current.day.isRestDay },
  }));

/** Replaces an exercise, or adds it at the end when the id is null. */
export function saveExercise(
  form: FormDays,
  dayId: number,
  exerciseId: number | null,
  exercise: ProgramExercise,
): FormDays {
  if (exerciseId !== null) {
    return updateDay(form, dayId, (current) => ({
      ...current,
      exercises: current.exercises?.map((entry) =>
        entry.id === exerciseId ? { ...entry, exercise } : entry,
      ),
    }));
  }

  const added = { id: form.nextId, exercise };
  return {
    ...updateDay(form, dayId, (current) => ({
      ...current,
      exercises: [...(current.exercises ?? []), added],
    })),
    nextId: form.nextId + 1,
  };
}

export const removeExercise = (
  form: FormDays,
  dayId: number,
  exerciseId: number,
): FormDays =>
  updateDay(form, dayId, (current) => ({
    ...current,
    exercises: current.exercises?.filter(({ id }) => id !== exerciseId),
  }));
