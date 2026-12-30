import { keepLeavingRows } from "@/lib/leavingRows";
import { useState } from "react";

export interface SlidingRow<Item> {
  item: Item;
  /** Its place in the list, from 1. */
  number: number;
  /** Added since the list was first shown, so it slides in. */
  isNew: boolean;
  /** Removed, and only still here to slide shut. */
  isLeaving: boolean;
}

/**
 * A row for each item, to draw in a SlideOpen. A removed item's row stays, as
 * it last looked, until dropRow is called after it slid shut.
 *
 * @param items Must stay the same array until something in it changes.
 */
export function useSlidingRows<Item extends { id: number }>(
  items: readonly Item[],
) {
  const [shown, setShown] = useState(() => ({
    items,
    rows: items.map((item, index): SlidingRow<Item> => ({
      item,
      number: index + 1,
      isNew: false,
      isLeaving: false,
    })),
  }));

  if (shown.items !== items) {
    const current = items.map((item, index): SlidingRow<Item> => ({
      item,
      number: index + 1,
      isNew: !shown.rows.some((row) => row.item.id === item.id),
      isLeaving: false,
    }));
    setShown({
      items,
      rows: [...keepLeavingRows(shown.rows, current, true, (row) => row.item.id)],
    });
  }

  const dropRow = (id: number) =>
    setShown((latest) => ({
      ...latest,
      rows: latest.rows.filter((row) => !row.isLeaving || row.item.id !== id),
    }));

  return { rows: shown.rows, dropRow };
}
