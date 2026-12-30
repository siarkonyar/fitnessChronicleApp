import type { SetSchema } from "@/types/types";
import type { z } from "zod";

export type Measure = z.infer<typeof SetSchema>["measure"];

/** The units a weight can have. */
export type WeightUnit = Extract<Measure, "kg" | "lbs">;

/** The unit written after a set's value. */
export const SET_UNITS: Record<Measure, string> = {
  kg: "kg",
  lbs: "lbs",
  time: "s",
  distance: "km",
  steps: "steps",
};

const DEFAULT_WHOLE_DIGITS = 3;
export const MAX_DECIMALS = 2;

/** How many digits a set's value may have before its decimals. */
export const MAX_WHOLE_DIGITS: Record<Measure, number> = {
  kg: DEFAULT_WHOLE_DIGITS,
  lbs: DEFAULT_WHOLE_DIGITS,
  distance: DEFAULT_WHOLE_DIGITS,
  time: 6,
  steps: 6,
};

/** Time, distance and steps are logged without reps. */
export const measureHasReps = (measure: Measure): boolean =>
  measure === "kg" || measure === "lbs";

/** A rep count or range as it is shown: "9-10" becomes "9–10". */
export const formatReps = (reps: string): string => reps.replace("-", "–");

/**
 * What a decimal field keeps of the typed text, or null when it refuses the
 * change: up to three digits (or maxWholeDigits), then up to two decimals.
 */
export function parseDecimalInput(
  text: string,
  maxWholeDigits: number = DEFAULT_WHOLE_DIGITS,
): string | null {
  const clean = text.replace(/[^0-9.,]/g, "");
  const [whole, decimals = "", ...rest] = clean.split(/[.,]/);
  const isAccepted =
    rest.length === 0 &&
    whole.length <= maxWholeDigits &&
    decimals.length <= MAX_DECIMALS;

  return isAccepted ? clean : null;
}

/**
 * As parseDecimalInput, for a field that takes whole numbers only. A separator
 * is refused: leaving it out would turn "8.5" into "85".
 */
export function parseWholeInput(text: string): string | null {
  if (/[.,]/.test(text)) return null;
  const clean = text.replace(/[^0-9]/g, "");
  return clean.length <= DEFAULT_WHOLE_DIGITS ? clean : null;
}
