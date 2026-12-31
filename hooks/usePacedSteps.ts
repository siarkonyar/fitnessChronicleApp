import type { CoachStep } from "@/lib/ai/coachProgress";
import { calendarPagesOf, readRangeOf } from "@/lib/ai/readDays";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";

/** The coach's tools often finish sooner than their animation can be seen. */
export const TOOL_MS = 1600;
/** Once the reply is there: just enough for the label symbols to land. */
export const HURRIED_TOOL_MS = 1000;
/** How long the calendar stays on a month when it shows several. */
export const MONTH_MS = 1500;

/** A calendar of several months is always leafed through to the latest. */
const stayOf = (step: CoachStep | undefined, isHurried: boolean, isReduced: boolean) => {
  if (!step || step.step === "thinking") return 0;

  const range = readRangeOf([step]);
  const months = range && !isReduced ? calendarPagesOf(range).length : 1;
  return months > 1 ? months * MONTH_MS : isHurried ? HURRIED_TOOL_MS : TOOL_MS;
};

/**
 * The steps to show now. Each tool stays the latest step for a moment, and the
 * ones after it wait. Steps that are there from the start are not replayed.
 */
export function usePacedSteps(
  steps: readonly CoachStep[],
  isHurried: boolean,
): { shownSteps: readonly CoachStep[]; isCaughtUp: boolean } {
  const [count, setCount] = useState(steps.length);
  const shownAtRef = useRef(0);
  const stay = stayOf(steps[count - 1], isHurried, useReducedMotion());
  const isBehind = count < steps.length;
  // A "thinking" between two tools that is over already would only flash.
  const isOver = steps[count]?.step === "thinking" && count + 1 < steps.length;
  const next = count + (isOver ? 2 : 1);

  useEffect(() => {
    shownAtRef.current = Date.now();
  }, [count]);

  useEffect(() => {
    if (!isBehind) return;

    const left = Math.max(0, stay - (Date.now() - shownAtRef.current));
    const timer = setTimeout(() => setCount(next), left);
    return () => clearTimeout(timer);
  }, [isBehind, next, stay]);

  return { shownSteps: steps.slice(0, count), isCaughtUp: !isBehind };
}
