/** Turns a running coach turn into the few things the app may see. */
import type { GenerateResponseChunk } from "genkit";
import type { CoachChunk } from "../types.js";

export type CoachStatus = Omit<Extract<CoachChunk, { type: "status" }>, "type">;

/** Called by a tool once its input is valid and its work really starts. */
export type ReportStep = (status: CoachStatus) => void;

export interface TurnProgress {
  reportStep: ReportStep;
  onChunk: (chunk: GenerateResponseChunk) => void;
}

const isSameStatus = (a: CoachChunk, b: CoachChunk | null): boolean =>
  a.type === "status" &&
  b?.type === "status" &&
  a.step === b.step &&
  a.startDate === b.startDate &&
  a.endDate === b.endDate;

/**
 * Progress for one coach turn.
 *
 * Tools report their own steps instead of this file reading the model's tool
 * requests: a request may be refused, and then nothing was read or built.
 *
 * Only text is taken from the model's stream, so reasoning, tool arguments,
 * tool output, and any part type Genkit adds later stay on the server.
 */
export const createTurnProgress = (
  send: (chunk: CoachChunk) => void,
): TurnProgress => {
  let lastSent: CoachChunk | null = null;

  const emit = (chunk: CoachChunk): void => {
    // Compared with the last chunk of any type: a repeat after text must still
    // go out, or the app would keep that text as the answer.
    if (isSameStatus(chunk, lastSent)) return;
    lastSent = chunk;
    send(chunk);
  };

  const reportStep: ReportStep = (status) => emit({ type: "status", ...status });

  return {
    reportStep,
    onChunk: ({ role, content }) => {
      // Genkit sends one "tool" chunk per round, once every tool has finished.
      // The model takes over again, which also ends the steps before it.
      if (role === "tool") {
        reportStep({ step: "thinking" });
        return;
      }

      for (const { text } of content) {
        if (text) emit({ type: "text", text });
      }
    },
  };
};
