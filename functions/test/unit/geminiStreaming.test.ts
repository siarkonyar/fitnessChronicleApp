import { afterEach, expect, it, vi } from "vitest";

import { coachFlow } from "../../src/ai/flows/coach.js";
import { getExerciseLogsByDateRange } from "../../src/data/exerciseLogs.js";
import type { CoachChunk } from "../../src/types.js";

// The real Gemini plugin with only the network replaced. Metering depends on
// the plugin reporting totals in streaming mode, which a fake model can't show.
vi.hoisted(() => { process.env.GEMINI_API_KEY = "test-key"; });
vi.mock("../../src/data/exerciseLogs.js", () => ({ getExerciseLogsByDateRange: vi.fn() }));
vi.mock("../../src/data/labels.js", () => ({ getAllLabels: vi.fn() }));
vi.mock("../../src/data/programs.js", () => ({ getPrograms: vi.fn() }));

const sse = (...items: { parts: unknown[]; total: number }[]) => new Response(
  items.map(({ parts, total }, index) => `data: ${JSON.stringify({
    candidates: [{ content: { role: "model", parts }, ...(index === items.length - 1 && { finishReason: "STOP" }) }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: total - 15, totalTokenCount: total },
  })}\r\n\r\n`).join(""),
  { headers: { "Content-Type": "text/event-stream" } },
);

afterEach(() => { vi.unstubAllGlobals(); });

it("streams Gemini's own chunks and still meters its totals", async () => {
  const range = { startDate: "2026-09-01", endDate: "2026-09-30" };
  vi.mocked(getExerciseLogsByDateRange).mockResolvedValue({ logs: [], truncated: false });
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(sse(
      { parts: [{ text: "Private thought", thought: true }], total: 20 },
      { parts: [{ functionCall: { name: "getWorkoutLogs", args: range }, thoughtSignature: "sig" }], total: 100 },
    ))
    .mockResolvedValueOnce(sse(
      { parts: [{ text: "Nothing " }], total: 30 },
      { parts: [{ text: "logged." }], total: 40 },
      { parts: [{ text: "", thoughtSignature: "sig" }], total: 50 },
    ));
  vi.stubGlobal("fetch", fetchMock);

  const chunks: CoachChunk[] = [];
  const prefs = { repType: "fixed", measure: "kg" } as const;
  const result = await coachFlow(
    { message: "How was September?", today: "2026-10-05", history: [], prefs },
    { context: { auth: { uid: "user" }, prefs }, onChunk: (chunk: CoachChunk) => { chunks.push(chunk); } },
  );

  expect(String(fetchMock.mock.calls[0][0])).toContain("streamGenerateContent");
  expect(chunks).toEqual([
    { type: "status", step: "thinking" },
    { type: "status", step: "readingWorkouts", ...range },
    { type: "status", step: "thinking" },
    { type: "text", text: "Nothing " },
    { type: "text", text: "logged." },
  ]);
  // The last round's total, as without streaming: Genkit does not add up rounds.
  expect(result).toMatchObject({ reply: "Nothing logged.", totalTokens: 50, inputTokens: 10, outputTokens: 5, thoughtsTokens: 35 });
});
