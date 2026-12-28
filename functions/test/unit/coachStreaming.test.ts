import { beforeEach, describe, expect, it, vi } from "vitest";

import { ai } from "../../src/ai/genkit.js";
import { coachFlow } from "../../src/ai/flows/coach.js";
import { getAllLabels } from "../../src/data/labels.js";
import type { CoachChunk } from "../../src/types.js";

// Unlike coachFlow.test.ts, ai.generate is real here: a fake model drives
// Genkit's own tool loop, so these are the chunks the SDK really produces.
vi.mock("../../src/ai/genkit.js", async () => {
  const { genkit, z } = await import("genkit");
  return { ai: genkit({ plugins: [], model: "fakeCoach" }), z, COACH_MODEL: "fakeCoach", COACH_THINKING_LEVEL: "MINIMAL" };
});
vi.mock("../../src/data/exerciseLogs.js", () => ({ getExerciseLogsByDateRange: vi.fn() }));
vi.mock("../../src/data/labels.js", () => ({ getAllLabels: vi.fn() }));
vi.mock("../../src/data/programs.js", () => ({ getPrograms: vi.fn() }));

const streamed: boolean[] = [];
ai.defineModel({ name: "fakeCoach", apiVersion: "v2", supports: { tools: true, multiturn: true, systemRole: true } }, async (request, { streamingRequested, sendChunk }) => {
  streamed.push(streamingRequested);
  const usage = { inputTokens: 10, outputTokens: 5, thoughtsTokens: 20, totalTokens: 35 };
  const hasToolResult = request.messages.some((message) => message.role === "tool");
  const content = hasToolResult
    ? [{ reasoning: "Private thought" }, { text: "You train " }, { text: "Push." }]
    : JSON.stringify(request.messages).includes("two years")
    ? [{ toolRequest: { name: "getWorkoutLogs", ref: "1", input: { startDate: "2024-01-01", endDate: "2026-01-01" } } }]
    : [{ text: "Let me check." }, { toolRequest: { name: "getLabels", ref: "1", input: {} } }];
  if (streamingRequested) content.forEach((part) => sendChunk({ content: [part] }));
  return { message: { role: "model", content }, finishReason: "stop", usage };
});

const request = { message: "What do I train?", today: "2026-10-05", history: [], prefs: { repType: "range", measure: "lbs" } as const };
const context = { auth: { uid: "verified-user" }, prefs: request.prefs };

beforeEach(() => {
  streamed.length = 0;
  vi.mocked(getAllLabels).mockResolvedValue([{ id: "1", label: "P", description: "Private label", dates: [] }] as never);
});

describe("coach streaming through Genkit's real tool loop", () => {
  it("streams progress in order and ends with exactly the final reply", async () => {
    const chunks: CoachChunk[] = [];
    const result = await coachFlow(request, { context, onChunk: (chunk: CoachChunk) => { chunks.push(chunk); } });
    expect(chunks).toEqual([
      { type: "status", step: "thinking" },
      { type: "text", text: "Let me check." },
      { type: "status", step: "readingLabels" },
      { type: "status", step: "thinking" },
      { type: "text", text: "You train " },
      { type: "text", text: "Push." },
    ]);
    const lastStatus = chunks.map((chunk) => chunk.type).lastIndexOf("status");
    const answer = chunks.slice(lastStatus + 1).map((chunk) => chunk.type === "text" ? chunk.text : "").join("");
    expect(result.reply).toBe(answer);
    expect(getAllLabels).toHaveBeenCalledWith("verified-user");
    expect(JSON.stringify(chunks)).not.toContain("Private");
  });

  it("never claims a read that the tool refused", async () => {
    const chunks: CoachChunk[] = [];
    await coachFlow({ ...request, message: "Compare two years" }, { context, onChunk: (chunk: CoachChunk) => { chunks.push(chunk); } });
    expect(chunks.filter((chunk) => chunk.type === "status")).toEqual([{ type: "status", step: "thinking" }]);
  });

  it("returns the same result with and without streaming", async () => {
    const plain = await coachFlow(request, { context });
    expect(streamed).toEqual([false, false]);
    const streaming = await coachFlow(request, { context, onChunk: () => {} });
    expect(streamed).toEqual([false, false, true, true]);
    expect({ ...streaming, latencyMs: 0 }).toEqual({ ...plain, latencyMs: 0 });
  });
});
