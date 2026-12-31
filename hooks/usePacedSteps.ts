import type { CoachStep } from "@/lib/ai/coachProgress";
import { useEffect, useRef, useState } from "react";

/** The coach's tools often finish sooner than their animation can be seen. */
export const TOOL_MS = 1600;
/** Once the reply is there, it does not wait for the full animation. */
export const HURRIED_TOOL_MS = 500;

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
  const isTool = count > 0 && steps[count - 1]?.step !== "thinking";
  const isBehind = count < steps.length;
  // A "thinking" between two tools that is over already would only flash.
  const isOver = steps[count]?.step === "thinking" && count + 1 < steps.length;
  const next = count + (isOver ? 2 : 1);

  useEffect(() => {
    shownAtRef.current = Date.now();
  }, [count]);

  useEffect(() => {
    if (!isBehind) return;

    const stay = isTool ? (isHurried ? HURRIED_TOOL_MS : TOOL_MS) : 0;
    const left = Math.max(0, stay - (Date.now() - shownAtRef.current));
    const timer = setTimeout(() => setCount(next), left);
    return () => clearTimeout(timer);
  }, [isBehind, isHurried, isTool, next]);

  return { shownSteps: steps.slice(0, count), isCaughtUp: !isBehind };
}
