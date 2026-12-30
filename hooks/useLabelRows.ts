import { keepLeavingRows } from "@/lib/leavingRows";
import type { LabelWithIdSchema } from "@/types/types";
import { useState } from "react";
import type { z } from "zod";

export type SavedLabel = z.infer<typeof LabelWithIdSchema>;

export interface LabelRow {
  label: SavedLabel;
  /** Shows the editor instead of the label. */
  isOpen: boolean;
  /** Added since the list was first shown, so it slides in. */
  isNew: boolean;
  /** Deleted, and only still here to slide shut. */
  isLeaving: boolean;
}

/** Whether `longer` holds one label more and is otherwise the same list. */
const hasOneMore = (longer: readonly string[], shorter: readonly string[]) =>
  longer.length === shorter.length + 1 &&
  shorter.every((id) => longer.includes(id));

function nextRows(
  rows: readonly LabelRow[],
  labels: readonly SavedLabel[],
  openId: string | null,
): readonly LabelRow[] {
  // By id, since loading again makes new objects.
  const ids = labels.map((label) => label.id);
  const knownIds = rows
    .filter((row) => !row.isLeaving)
    .map((row) => row.label.id);
  const isAddition = hasOneMore(ids, knownIds);
  const current = labels.map((label) => ({
    label,
    isOpen: label.id === openId,
    isNew: isAddition && !knownIds.includes(label.id),
    isLeaving: false,
  }));

  return keepLeavingRows(
    rows,
    current,
    hasOneMore(knownIds, ids),
    (row) => row.label.id,
  );
}

const firstRows = (
  labels: readonly SavedLabel[],
  openId: string | null,
): readonly LabelRow[] =>
  labels.map((label) => ({
    label,
    isOpen: label.id === openId,
    isNew: false,
    isLeaving: false,
  }));

/**
 * The rows of a label list. A deleted label's row stays, as it last looked,
 * until dropRow is called after it slid shut.
 */
export function useLabelRows(
  labels: readonly SavedLabel[],
  openId: string | null,
) {
  const [shown, setShown] = useState(() => ({
    labels,
    openId,
    rows: firstRows(labels, openId),
  }));

  if (shown.labels !== labels || shown.openId !== openId) {
    setShown({ labels, openId, rows: nextRows(shown.rows, labels, openId) });
  }

  const dropRow = (id: string) =>
    setShown((current) => ({
      ...current,
      rows: current.rows.filter((row) => !row.isLeaving || row.label.id !== id),
    }));

  return { rows: shown.rows, dropRow };
}
