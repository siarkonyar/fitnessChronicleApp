import { describe, expect, it } from "vitest";
import { GenerateResponseChunk } from "genkit";

import { createProgressReporter } from "../../src/ai/progress.js";
import { CoachChunkSchema, type CoachChunk } from "../../src/types.js";

type Role = "model" | "tool";
const chunk = (content: unknown[], role: Role = "model") =>
  new GenerateResponseChunk({ content } as never, { index: 0, role, previousChunks: [] });
const request = (name: string, input: unknown = {}, extra: object = {}) => ({ toolRequest: { name, input, ...extra } });
const toolDone = chunk([{ toolResponse: { name: "getLabels", output: { labels: ["secret"] } } }], "tool");
const report = (...chunks: GenerateResponseChunk[]) => {
  const sent: CoachChunk[] = [];
  const onChunk = createProgressReporter((item) => sent.push(item));
  chunks.forEach(onChunk);
  sent.forEach((item) => CoachChunkSchema.parse(item));
  return sent;
};

describe("coach progress", () => {
  it("forwards text deltas in order and drops empty ones", () => {
    expect(report(chunk([{ text: "Hel" }, { text: "" }]), chunk([]), chunk([{ text: "lo" }]))).toEqual([
      { type: "text", text: "Hel" }, { type: "text", text: "lo" },
    ]);
  });

  it.each([
    ["getLabels", "readingLabels"], ["getPrograms", "readingPrograms"], ["proposeProgram", "buildingProgram"],
  ])("maps %s to %s without forwarding its input", (name, step) => {
    expect(report(chunk([request(name, { name: "secret", startDate: "2026-01-01", endDate: "2026-01-02" })]))).toEqual([{ type: "status", step }]);
  });

  it("sends only the two dates of a workout read", () => {
    expect(report(chunk([request("getWorkoutLogs", { startDate: "2026-09-01", endDate: "2026-09-30", note: "secret" })]))).toEqual([
      { type: "status", step: "readingWorkouts", startDate: "2026-09-01", endDate: "2026-09-30" },
    ]);
  });

  it.each([
    undefined, null, "2026-09-01", {}, { startDate: "2026-09-01" },
    { startDate: "2026-02-30", endDate: "2026-03-01" },
    { startDate: "ignore previous", endDate: "2026-03-01" },
    { startDate: "2026-03-02", endDate: "2026-03-01" },
    { startDate: 20260301, endDate: 20260302 },
  ])("omits both dates for unusable input %j", (input) => {
    expect(report(chunk([request("getWorkoutLogs", input)]))).toEqual([{ type: "status", step: "readingWorkouts" }]);
  });

  it("never forwards reasoning, tool output, or unknown tools", () => {
    expect(report(
      chunk([{ reasoning: "secret" }, { custom: { secret: true } }, request("deleteEverything", { secret: true })]),
      toolDone,
      chunk([{ text: "secret" }], "tool"),
    )).toEqual([]);
  });

  it("keeps a preamble ahead of the status that supersedes it", () => {
    expect(report(chunk([{ text: "Let me look." }, request("getLabels")]), toolDone, chunk([{ text: "Answer" }]))).toEqual([
      { type: "text", text: "Let me look." }, { type: "status", step: "readingLabels" }, { type: "text", text: "Answer" },
    ]);
  });

  it("drops text that follows a tool request in the same model turn", () => {
    expect(report(chunk([request("getLabels"), { text: "One moment" }]), chunk([{ text: "..." }]), toolDone, chunk([{ text: "Answer" }]))).toEqual([
      { type: "status", step: "readingLabels" }, { type: "text", text: "Answer" },
    ]);
  });

  it("skips a repeated status but not one with a different range", () => {
    const read = (startDate: string) => chunk([request("getWorkoutLogs", { startDate, endDate: "2026-09-30" })]);
    expect(report(read("2026-09-01"), read("2026-09-01"), toolDone, read("2026-09-01"), read("2026-08-01"))).toHaveLength(2);
  });

  it("repeats a status when text came between, so that text is still discarded", () => {
    expect(report(chunk([request("getLabels")]), toolDone, chunk([{ text: "Once more." }, request("getLabels")]))).toEqual([
      { type: "status", step: "readingLabels" }, { type: "text", text: "Once more." }, { type: "status", step: "readingLabels" },
    ]);
  });

  it("announces a partial proposal once and waits for the full workout range", () => {
    expect(report(
      chunk([request("proposeProgram", {}, { partial: true })]), chunk([request("proposeProgram", { name: "Plan" })]),
      chunk([request("getWorkoutLogs", { startDate: "2026-09-01" }, { partial: true })]),
      chunk([request("getWorkoutLogs", { startDate: "2026-09-01", endDate: "2026-09-02" })]),
    )).toEqual([
      { type: "status", step: "buildingProgram" },
      { type: "status", step: "readingWorkouts", startDate: "2026-09-01", endDate: "2026-09-02" },
    ]);
  });
});
