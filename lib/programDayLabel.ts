import {
  asignLabelToDay,
  deleteAssignment,
  getAllLabels,
  getLabelAsignmentByDate,
} from "@/lib/firebase/label";
import { findOwnLabel } from "@/lib/programLabels";
import type { ProgramDaySchema } from "@/types/types";
import type { z } from "zod";

type ProgramDay = z.infer<typeof ProgramDaySchema>;

export interface ProgramDayLabelChange {
  /** The calendar date to label, as YYYY-MM-DD. */
  date: string;
  /** The program day that date now stands for. */
  day: ProgramDay;
  /**
   * The days of the program followed until now. When the new day has no label,
   * a label of one of these is out of date and is removed from the date. Any
   * other label was the user's own choice and stays.
   */
  previousDays?: readonly ProgramDay[];
}

/** Gives a date the label of its program day. */
export async function applyProgramDayLabel({
  date,
  day,
  previousDays = [],
}: ProgramDayLabelChange): Promise<void> {
  const ownLabels = await getAllLabels();
  const label = day.isRestDay ? undefined : findOwnLabel(day.label, ownLabels);

  if (label) {
    await asignLabelToDay({ date, labelId: label.id });
    return;
  }

  const current = await getLabelAsignmentByDate(date);
  const isFromProgram =
    current !== null &&
    previousDays.some(
      (previous) => findOwnLabel(previous.label, ownLabels)?.id === current.id,
    );
  if (isFromProgram) await deleteAssignment(date);
}
