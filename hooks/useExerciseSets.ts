import { getDefaultRepType } from "@/lib/offlineStorage";
import type { SetType } from "@/lib/setTypes";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

/** One set as an exercise form holds it, in whatever unit the form uses. */
export interface FormSet {
  /** Unique within the form, and the same for as long as the set exists. */
  id: number;
  setType: SetType;
  value: string;
  reps: string;
}

/** A set to load into the form. Logged and program sets both fit. */
export interface SavedSet {
  setType?: SetType;
  value?: string;
  reps?: string;
}

/** Whether reps are typed as a number or picked from the rep ranges. */
export type RepType = "range" | "fixed";

export interface ExerciseSets {
  sets: readonly FormSet[];
  /** The one set that is open for editing, or null. */
  openId: number | null;
  /** The user's choice in Settings; "range" until it has been read. */
  repType: RepType;
  /** Opens this set and closes the open one; null only closes. */
  openSet: (id: number | null) => void;
  /** Adds an empty normal set at the end and opens it. */
  addSet: () => void;
  /** Adds a copy at the end and opens it. */
  copySet: (id: number) => void;
  removeSet: (id: number) => void;
  updateSet: (id: number, patch: Partial<Omit<FormSet, "id">>) => void;
  /**
   * Loads these sets in place of all others, closed. An empty list resets the
   * form. Safe to call while rendering, for state that follows loaded data.
   */
  replaceSets: (saved: readonly SavedSet[]) => void;
}

interface SetsState {
  sets: readonly FormSet[];
  openId: number | null;
  nextId: number;
}

const NEW_SET: Omit<FormSet, "id"> = {
  setType: "normal",
  value: "0",
  reps: "1",
};

/**
 * What a form shows for a saved set, which may lack some of its parts. A number
 * that was saved empty is 0, as when its field is left empty.
 */
export const toFormValues = ({
  setType,
  value,
  reps,
}: SavedSet): Omit<FormSet, "id"> => ({
  setType: setType ?? NEW_SET.setType,
  value: value === "" ? "0" : (value ?? NEW_SET.value),
  reps: reps === "" ? "0" : (reps ?? NEW_SET.reps),
});

/**
 * Loaded sets are numbered from 0 each time, so loading again changes the rows
 * in place instead of swapping them all.
 */
const load = (saved: readonly SavedSet[]): SetsState => ({
  sets: saved.map((set, id) => ({ id, ...toFormValues(set) })),
  openId: null,
  nextId: saved.length,
});

const append = (state: SetsState, set: Omit<FormSet, "id">): SetsState => ({
  sets: [...state.sets, { ...set, id: state.nextId }],
  openId: state.nextId,
  nextId: state.nextId + 1,
});

/**
 * The sets of one exercise form. The unit is not kept here, so switching it
 * leaves the sets as they are.
 *
 * @param initial The sets to start with; later changes to it are ignored.
 */
export function useExerciseSets(
  initial: readonly SavedSet[] = [],
): ExerciseSets {
  const [state, setState] = useState(() => load(initial));
  const [isRepsFixed, setIsRepsFixed] = useState(false);

  useEffect(() => {
    getDefaultRepType().then(setIsRepsFixed);
  }, []);

  // Another set opens or the open one goes, so the keyboard goes too. That
  // blurs the field, which then replaces an empty number with 0.
  const changeOpenSet = (change: (current: SetsState) => SetsState) => {
    Keyboard.dismiss();
    setState(change);
  };

  return {
    sets: state.sets,
    openId: state.openId,
    repType: isRepsFixed ? "fixed" : "range",
    openSet: (id) => changeOpenSet((current) => ({ ...current, openId: id })),
    addSet: () => changeOpenSet((current) => append(current, NEW_SET)),
    copySet: (id) =>
      changeOpenSet((current) => {
        const original = current.sets.find((set) => set.id === id);
        if (!original) return current;
        // A field that has the focus may be empty; it turns to 0 on leaving.
        const { setType, value, reps } = original;
        return append(current, {
          setType,
          value: value || "0",
          reps: reps || "0",
        });
      }),
    removeSet: (id) =>
      changeOpenSet((current) => ({
        ...current,
        sets: current.sets.filter((set) => set.id !== id),
        openId: null,
      })),
    updateSet: (id, patch) =>
      setState((current) => ({
        ...current,
        sets: current.sets.map((set) =>
          set.id === id ? { ...set, ...patch } : set,
        ),
      })),
    replaceSets: (saved) => setState(load(saved)),
  };
}
