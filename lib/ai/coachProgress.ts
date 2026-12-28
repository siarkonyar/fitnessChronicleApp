import { z } from "zod";

/**
 * What the coach is doing while a reply is being made.
 *
 * The server sends facts (which step, which dates) and the wording lives here,
 * so copy can change without a deploy.
 */
const CoachStepSchema = z.object({
  step: z.enum([
    "thinking",
    "readingWorkouts",
    "readingLabels",
    "readingPrograms",
    "buildingProgram",
  ]),
  startDate: z.iso.date().optional().catch(undefined),
  endDate: z.iso.date().optional().catch(undefined),
});

export type CoachStep = z.infer<typeof CoachStepSchema>;

const CoachChunkSchema = z.discriminatedUnion("type", [
  CoachStepSchema.extend({ type: z.literal("status") }),
  z.object({ type: z.literal("text"), text: z.string() }),
]);

export type CoachChunk = z.infer<typeof CoachChunkSchema>;

export interface CoachProgress {
  /** Every step so far, oldest first. See toStepRows for which still run. */
  steps: readonly CoachStep[];
  /** The part of the reply written so far. */
  text: string;
}

export const EMPTY_PROGRESS: CoachProgress = { steps: [], text: "" };

/**
 * Null for a chunk this build does not know. A newer server may send new
 * steps, and an unreadable progress note must never fail a paid reply.
 */
export const parseCoachChunk = (value: unknown): CoachChunk | null => {
  const parsed = CoachChunkSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
};

/**
 * A new step discards the text before it: the model sometimes writes a line
 * such as "Let me check" before it calls a tool, and that is not the answer.
 */
export const applyCoachChunk = (
  progress: CoachProgress,
  chunk: CoachChunk,
): CoachProgress => {
  if (chunk.type === "text") {
    return { ...progress, text: progress.text + chunk.text };
  }

  const { type: _type, ...step } = chunk;
  return { steps: [...progress.steps, step], text: "" };
};

export interface StepRow {
  label: string;
  isRunning: boolean;
}

/**
 * The steps as the user reads them.
 *
 * The server reports "thinking" again once a round of tools has finished, so
 * everything after the last "thinking" is still running, however many tools
 * run at once. Later "thinking" steps are shown only while they run, since a
 * list of finished ones would say nothing.
 */
export const toStepRows = (
  steps: readonly CoachStep[],
  today: string,
): StepRow[] => {
  const lastThinking = steps.map(({ step }) => step).lastIndexOf("thinking");
  const isLast = (index: number) => index === steps.length - 1;

  return steps
    .map((step, index) => ({
      label:
        step.step === "thinking" && index > 0
          ? "Working out your answer"
          : describeCoachStep(step, today),
      isRunning: index > lastThinking || isLast(index),
      isHidden: step.step === "thinking" && index > 0 && !isLast(index),
    }))
    .filter(({ isHidden }) => !isHidden)
    .map(({ label, isRunning }) => ({ label, isRunning }));
};

const formatDay = (date: string, withYear: boolean): string =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" }),
  });

const describeRange = (
  startDate: string,
  endDate: string,
  today: string,
): string => {
  const thisYear = today.slice(0, 4);
  const withYear =
    !startDate.startsWith(thisYear) || !endDate.startsWith(thisYear);
  const start = formatDay(startDate, withYear);

  return startDate === endDate
    ? start
    : `${start} – ${formatDay(endDate, withYear)}`;
};

export const describeCoachStep = (
  { step, startDate, endDate }: CoachStep,
  today: string,
): string => {
  switch (step) {
    case "thinking":
      return "Thinking about your question";
    case "readingWorkouts":
      return startDate && endDate
        ? `Reading your workouts, ${describeRange(startDate, endDate, today)}`
        : "Reading your workouts";
    case "readingLabels":
      return "Checking your workout labels";
    case "readingPrograms":
      return "Looking at your programs";
    case "buildingProgram":
      return "Putting your program together";
  }
};
