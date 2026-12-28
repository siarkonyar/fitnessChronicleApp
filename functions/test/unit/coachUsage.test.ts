import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { coachFlow } from "../../src/ai/flows/coach.js";
import { captureAiGeneration } from "../../src/ai/posthog.js";
import { createUsageMeter } from "../../src/ai/usageMeter.js";
import { getAllLabels } from "../../src/data/labels.js";

// The real Genkit tool loop and Gemini plugin, with only the network replaced.
// Mocking ai.generate would hide the bug these tests cover: Genkit reports the
// usage of the last model call only.
vi.hoisted(() => { process.env.GEMINI_API_KEY = "test-key"; });
vi.mock("../../src/data/exerciseLogs.js", () => ({ getExerciseLogsByDateRange: vi.fn() }));
vi.mock("../../src/data/labels.js", () => ({ getAllLabels: vi.fn() }));
vi.mock("../../src/data/programs.js", () => ({ getPrograms: vi.fn() }));
vi.mock("../../src/ai/posthog.js", async (importOriginal) => ({ ...await importOriginal<object>(), captureAiGeneration: vi.fn() }));

const prefs = { repType: "fixed", measure: "kg" } as const;
const request = (message = "Which labels do I have?") => ({ message, today: "2026-10-05", history: [], prefs });
const usageOf = (total: number) => ({ promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: total - 15, totalTokenCount: total });
const gemini = (part: unknown, usageMetadata?: object) => new Response(
  JSON.stringify({ candidates: [{ content: { role: "model", parts: [part] }, finishReason: "STOP" }], usageMetadata }),
  { headers: { "Content-Type": "application/json" } },
);
const lookup = (total: number) => gemini({ functionCall: { name: "getLabels", args: {} } }, usageOf(total));
const answer = (total: number) => gemini({ text: "Push and pull." }, usageOf(total));

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.clearAllMocks();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(getAllLabels).mockResolvedValue([]);
});
afterEach(() => { vi.unstubAllGlobals(); });

describe("coach usage across model calls", () => {
  it("adds up every call in a turn that looks something up", async () => {
    const aiObservability = { distinctId: "user", traceId: "trace", sessionId: null };
    fetchMock.mockResolvedValueOnce(lookup(100)).mockResolvedValueOnce(lookup(40)).mockResolvedValueOnce(answer(50));

    const result = await coachFlow(request(), { context: { auth: { uid: "user" }, prefs, aiObservability } });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result).toMatchObject({ reply: "Push and pull.", totalTokens: 190, inputTokens: 30, outputTokens: 15, thoughtsTokens: 145 });
    expect(captureAiGeneration).toHaveBeenCalledWith(aiObservability, expect.objectContaining({ totalTokens: 190, inputTokens: 30, outputTokens: 15 }));
  });

  it("counts a turn without lookups once", async () => {
    fetchMock.mockResolvedValueOnce(answer(50));
    expect(await coachFlow(request(), { context: { auth: { uid: "user" }, prefs } })).toMatchObject({ totalTokens: 50, inputTokens: 10, outputTokens: 5, thoughtsTokens: 35 });
  });

  it("keeps the other calls when one reports no usage", async () => {
    fetchMock.mockResolvedValueOnce(lookup(100)).mockResolvedValueOnce(gemini({ text: "Push and pull." }));
    expect(await coachFlow(request(), { context: { auth: { uid: "user" }, prefs } })).toMatchObject({ totalTokens: 100, inputTokens: 10, outputTokens: 5, thoughtsTokens: 85 });
  });

  it("does not mix the usage of turns that run at the same time", async () => {
    fetchMock.mockImplementation(async (_url, init) => {
      const body = String(init?.body);
      const base = body.includes("first user") ? 100 : 1000;
      return body.includes("functionResponse") ? answer(base + 1) : lookup(base);
    });
    const run = (uid: string) => coachFlow(request(`Hello from the ${uid} user`), { context: { auth: { uid }, prefs } });
    const [first, second] = await Promise.all([run("first"), run("second")]);
    expect(first.totalTokens).toBe(201);
    expect(second.totalTokens).toBe(2001);
  });

  it("reports the completed calls when a later call fails", async () => {
    const aiObservability = { distinctId: "user", traceId: "trace", sessionId: null };
    const usageMeter = createUsageMeter();
    fetchMock.mockResolvedValueOnce(lookup(100)).mockResolvedValue(new Response("{}", { status: 400 }));

    await expect(coachFlow(request(), { context: { auth: { uid: "user" }, prefs, aiObservability, usageMeter } })).rejects.toThrow();

    expect(usageMeter.total()).toEqual({ totalTokens: 100, inputTokens: 10, outputTokens: 5, thoughtsTokens: 85 });
    expect(captureAiGeneration).toHaveBeenCalledWith(aiObservability, expect.objectContaining({ failed: true, totalTokens: 100, inputTokens: 10, outputTokens: 5 }));
  });

  it("reports every call when the model never stops asking for tools", async () => {
    const usageMeter = createUsageMeter();
    fetchMock.mockImplementation(async () => lookup(100));

    await expect(coachFlow(request(), { context: { auth: { uid: "user" }, prefs, usageMeter } })).rejects.toThrow();

    expect(usageMeter.total().totalTokens).toBe(fetchMock.mock.calls.length * 100);
    expect(fetchMock.mock.calls.length).toBeGreaterThan(1);
  });
});
