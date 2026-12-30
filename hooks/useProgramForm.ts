import {
  addDay,
  chooseLabel,
  loadDays,
  removeDay,
  removeExercise,
  saveExercise,
  toggleRestDay,
  toSavedDays,
  type FormDay,
  type FormDays,
  type ProgramDay,
} from "@/lib/programForm";
import { useState } from "react";

type Change<Args extends unknown[]> = (form: FormDays, ...args: Args) => FormDays;

export interface ProgramFormState {
  name: string;
  setName: (name: string) => void;
  days: readonly FormDay[];
  addDay: () => void;
  removeDay: (dayId: number) => void;
  /** Also turns a rest day into a workout day. */
  chooseLabel: (
    dayId: number,
    label: NonNullable<ProgramDay["label"]>,
  ) => void;
  /** Its label and exercises are kept for turning it back. */
  toggleRestDay: (dayId: number) => void;
  /** Replaces an exercise, or adds it when the id is null. */
  saveExercise: (
    dayId: number,
    exerciseId: number | null,
    exercise: NonNullable<ProgramDay["exercises"]>[number],
  ) => void;
  removeExercise: (dayId: number, exerciseId: number) => void;
  /** The days as a program stores them. */
  toDays: () => ProgramDay[];
}

/**
 * The form behind Create Program and Edit Program.
 *
 * @param initialName What to start with, like initialDays. Later changes to
 *   either are ignored, so they never take away what was typed.
 */
export function useProgramForm(
  initialName = "",
  initialDays: readonly ProgramDay[] = [],
): ProgramFormState {
  const [name, setName] = useState(initialName);
  const [form, setForm] = useState(() => loadDays(initialDays));

  const apply =
    <Args extends unknown[]>(change: Change<Args>) =>
    (...args: Args) =>
      setForm((current) => change(current, ...args));

  return {
    name,
    setName,
    days: form.days,
    addDay: apply(addDay),
    removeDay: apply(removeDay),
    chooseLabel: apply(chooseLabel),
    toggleRestDay: apply(toggleRestDay),
    saveExercise: apply(saveExercise),
    removeExercise: apply(removeExercise),
    toDays: () => toSavedDays(form.days),
  };
}
