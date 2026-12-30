import type { FormSet } from "@/hooks/useExerciseSets";
import { keepLeavingRows } from "@/lib/leavingRows";
import { numberNormalSets } from "@/lib/setTypes";
import { useState } from "react";

export interface SetRow {
  set: FormSet;
  /** What a normal set shows in its mark. */
  number: number;
  isOpen: boolean;
  /** Removed from the form, and only still here to slide shut. */
  isLeaving: boolean;
}

function nextRows(
  rows: readonly SetRow[],
  sets: readonly FormSet[],
  openId: number | null,
): readonly SetRow[] {
  const numbers = numberNormalSets(sets);
  const current: readonly SetRow[] = sets.map((set, index) => ({
    set,
    number: numbers[index],
    isOpen: set.id === openId,
    isLeaving: false,
  }));

  // One set fewer with the others untouched. Loading other sets replaces them
  // all, and those go at once.
  const known = rows.filter((row) => !row.isLeaving).map((row) => row.set);
  const isRemoval =
    sets.length === known.length - 1 && sets.every((set) => known.includes(set));

  return keepLeavingRows(rows, current, isRemoval, (row) => row.set.id);
}

/**
 * The rows of a set editor. A removed set is gone from the form at once; its
 * row stays, as it last looked, until dropRow is called after it slid shut.
 */
export function useSetRows(sets: readonly FormSet[], openId: number | null) {
  const [shown, setShown] = useState(() => ({
    sets,
    openId,
    rows: nextRows([], sets, openId),
  }));

  if (shown.sets !== sets || shown.openId !== openId) {
    setShown({ sets, openId, rows: nextRows(shown.rows, sets, openId) });
  }

  const dropRow = (id: number) =>
    setShown((current) => ({
      ...current,
      rows: current.rows.filter((row) => !row.isLeaving || row.set.id !== id),
    }));

  return { rows: shown.rows, dropRow };
}
