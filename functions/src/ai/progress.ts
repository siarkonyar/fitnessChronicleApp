/** Turns Genkit's raw stream into the few things the app may see. */
import type { GenerateResponseChunk } from "genkit";
import { isCalendarDate, type CoachChunk } from "../types.js";

type StatusChunk = Extract<CoachChunk, { type: "status" }>;
type ToolRequest = GenerateResponseChunk["toolRequests"][number]["toolRequest"];

/** The model chose these arguments, so nothing but two real dates gets out. */
const toDateRange = (
  input: unknown,
): Pick<StatusChunk, "startDate" | "endDate"> => {
  const { startDate, endDate } = (input ?? {}) as Record<string, unknown>;

  if (typeof startDate !== "string" || !isCalendarDate(startDate)) return {};
  if (typeof endDate !== "string" || !isCalendarDate(endDate)) return {};
  return startDate <= endDate ? { startDate, endDate } : {};
};

const toStatus = ({ name, input, partial }: ToolRequest): StatusChunk | null => {
  switch (name) {
    case "getWorkoutLogs":
      // A half-streamed request may not have its dates yet.
      return partial
        ? null
        : { type: "status", step: "readingWorkouts", ...toDateRange(input) };
    case "getLabels":
      return { type: "status", step: "readingLabels" };
    case "getPrograms":
      return { type: "status", step: "readingPrograms" };
    case "proposeProgram":
      return { type: "status", step: "buildingProgram" };
    default:
      return null;
  }
};

const isSameStatus = (a: StatusChunk, b: CoachChunk | null): boolean =>
  b?.type === "status" &&
  a.step === b.step &&
  a.startDate === b.startDate &&
  a.endDate === b.endDate;

/**
 * Builds the onChunk callback for one coach turn.
 *
 * An allowlist: only text parts and known tool names are read, so reasoning,
 * tool output, and any part type Genkit adds later stay on the server.
 */
export const createProgressReporter = (
  send: (chunk: CoachChunk) => void,
): ((chunk: GenerateResponseChunk) => void) => {
  let lastSent: CoachChunk | null = null;
  let isAwaitingTools = false;

  const emit = (chunk: CoachChunk): void => {
    lastSent = chunk;
    send(chunk);
  };

  return ({ role, content }) => {
    // Genkit sends one "tool" chunk per round, once every tool has finished.
    if (role === "tool") {
      isAwaitingTools = false;
      return;
    }

    for (const part of content) {
      if (part.toolRequest) {
        isAwaitingTools = true;
        const status = toStatus(part.toolRequest);
        // Compared with the last chunk of any type: a repeat after text must
        // still go out, or the app would keep that text as the answer.
        if (status && !isSameStatus(status, lastSent)) emit(status);
        continue;
      }

      // Text after a tool request is also a preamble, but no status follows to
      // make the app discard it.
      if (part.text && !isAwaitingTools) emit({ type: "text", text: part.text });
    }
  };
};
