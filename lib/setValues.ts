import type { SetSchema } from "@/types/types";
import type { z } from "zod";

export type Measure = z.infer<typeof SetSchema>["measure"];

/** The unit written after a set's value. */
export const SET_UNITS: Record<Measure, string> = {
  kg: "kg",
  lbs: "lbs",
  time: "s",
  distance: "km",
  steps: "steps",
};

const MAX_WHOLE_DIGITS = 3;
const MAX_DECIMALS = 2;

/** Time, distance and steps are logged without reps. */
export const measureHasReps = (measure: Measure): boolean =>
  measure === "kg" || measure === "lbs";

/** A rep count or range as it is shown: "9-10" becomes "9–10". */
export const formatReps = (reps: string): string => reps.replace("-", "–");

/**
 * What a decimal field keeps of the typed text, or null when it refuses the
 * change: up to three digits, then up to two decimals.
 */
export function parseDecimalInput(text: string): string | null {
  const clean = text.replace(/[^0-9.,]/g, "");
  const [whole, decimals = "", ...rest] = clean.split(/[.,]/);
  const isAccepted =
    rest.length === 0 &&
    whole.length <= MAX_WHOLE_DIGITS &&
    decimals.length <= MAX_DECIMALS;

  return isAccepted ? clean : null;
}

/** As parseDecimalInput, for a field that takes whole numbers only. */
export function parseWholeInput(text: string): string | null {
  const clean = text.replace(/[^0-9]/g, "");
  return clean.length <= MAX_WHOLE_DIGITS ? clean : null;
}
