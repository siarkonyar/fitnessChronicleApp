import {
  toFormValues,
  useExerciseSets,
  type ExerciseSets,
  type SavedSet,
} from "@/hooks/useExerciseSets";
import { measureOf, toLoggedSets } from "@/lib/exerciseForm";
import { toStoredName } from "@/lib/exerciseNames";
import type { Measure } from "@/lib/setValues";
import { toTitleCase } from "@/lib/utils";
import { useState } from "react";

type SavedExerciseSet = SavedSet & { measure?: string };

export interface SavedExercise {
  activity: string;
  sets: readonly SavedExerciseSet[];
}

export interface ExerciseForm {
  title: string;
  /** Keeps its identity, like a state setter. */
  setTitle: (title: string) => void;
  measure: Measure;
  /** Switches the unit and leaves the figures alone. Keeps its identity. */
  setMeasure: (measure: Measure) => void;
  sets: ExerciseSets;
  /** Fills the form from a saved exercise. Safe to call while rendering. */
  load: (exercise: SavedExercise) => void;
  /** Replaces the sets and their unit, and keeps the name. */
  loadSets: (sets: readonly SavedExerciseSet[]) => void;
  /** Empties the name and the sets. */
  reset: () => void;
  /** Whether saving the form would change this exercise. */
  differsFrom: (exercise: SavedExercise) => boolean;
}

/**
 * The form behind Log Exercise and Edit Exercise.
 *
 * @param initial What to start with; later changes to it are ignored.
 */
export function useExerciseForm(initial?: SavedExercise): ExerciseForm {
  const [title, setTitle] = useState(() => toTitleCase(initial?.activity ?? ""));
  const [measure, setMeasure] = useState(() => measureOf(initial?.sets ?? []));
  const sets = useExerciseSets(initial?.sets);

  const loadSets = (saved: readonly SavedExerciseSet[]) => {
    setMeasure(measureOf(saved));
    sets.replaceSets(saved);
  };

  return {
    title,
    setTitle,
    measure,
    setMeasure,
    sets,
    load: (exercise) => {
      setTitle(toTitleCase(exercise.activity));
      loadSets(exercise.sets);
    },
    loadSets,
    reset: () => {
      setTitle("");
      sets.replaceSets([]);
    },
    differsFrom: (exercise) => {
      const saved = toLoggedSets(
        exercise.sets.map(toFormValues),
        measureOf(exercise.sets),
      );
      return (
        toStoredName(title) !== toStoredName(exercise.activity) ||
        JSON.stringify(toLoggedSets(sets.sets, measure)) !==
          JSON.stringify(saved)
      );
    },
  };
}
