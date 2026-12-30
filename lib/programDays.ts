import type { ProgramDaySchema } from "@/types/types";
import type { z } from "zod";

type ProgramDay = Pick<
  z.infer<typeof ProgramDaySchema>,
  "isRestDay" | "label"
>;

/** What a program day is called: the name of its label, or "Rest day". */
export function programDayName({ isRestDay, label }: ProgramDay): string {
  if (isRestDay) return "Rest day";
  return label?.description ?? label?.label ?? "Workout day";
}

/**
 * A program day for a screen reader, such as "Day 2, Pull, current day". The
 * index counts from 0.
 */
export function describeProgramDay(
  day: ProgramDay,
  index: number,
  isCurrent: boolean,
): string {
  const description = `Day ${index + 1}, ${programDayName(day)}`;
  return isCurrent ? `${description}, current day` : description;
}
