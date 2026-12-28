import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CallableRequest, CallableResponse } from "firebase-functions/https";

import { chatWithCoach, getUsagePercentage, ping } from "../../src/index.js";
import { coachFlow } from "../../src/ai/flows/coach.js";
import type { UsageMeter } from "../../src/ai/usageMeter.js";
import { checkQuota, toPercentUsed, type QuotaDecision } from "../../src/quota/check.js";
import { recordUsage } from "../../src/quota/record.js";
import { recordTurn } from "../../src/telemetry/aiTurn.js";
import { getAiObservabilityContext, flushAiObservability } from "../../src/ai/posthog.js";

vi.mock("../../src/ai/flows/coach.js", () => ({ coachFlow: vi.fn() }));
vi.mock("../../src/ai/genkit.js", () => ({ COACH_MODEL: "test-model", COACH_THINKING_LEVEL: "minimal" }));
vi.mock("../../src/quota/check.js", async (importOriginal) => ({ ...await importOriginal<object>(), checkQuota: vi.fn() }));
vi.mock("../../src/quota/record.js", () => ({ recordUsage: vi.fn() }));
vi.mock("../../src/telemetry/aiTurn.js", () => ({ recordTurn: vi.fn() }));
vi.mock("../../src/ai/posthog.js", () => ({ getAiObservabilityContext: vi.fn(), flushAiObservability: vi.fn() }));
vi.mock("../../src/data/firestore.js", () => ({}));
vi.mock("../../src/account/createAiUsage.js", () => ({ onUserCreated: {} }));
vi.mock("../../src/account/deleteAiUsage.js", () => ({ onUserDeleted: {} }));
vi.mock("../../src/consent/recordConsentChange.js", () => ({ onConsentChanged: {} }));
vi.mock("../../src/revenuecat/syncCustomer.js", () => ({ onRevenueCatCustomerWritten: {} }));

const input = () => ({ message: "Private message", history: [], today: new Date().toISOString().slice(0, 10), prefs: { repType: "fixed", measure: "kg" } });
const request = (data: unknown = input(), uid: string | undefined = "verified-user") => ({ data, ...(uid && { auth: { uid, token: {} } }) }) as CallableRequest;
const quota = (): QuotaDecision => ({ allowed: true, tokensUsed: 100, cap: 60000, percentUsed: 0, tier: "free", resetsAt: new Date("2026-12-01T00:00:00Z"), activeUntil: null, productId: null });
const result = () => ({ reply: "A useful reply", totalTokens: 900, inputTokens: 100, outputTokens: 200, thoughtsTokens: 600, toolCalls: ["getLabels"], latencyMs: 12, usedFallbackReply: false });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(checkQuota).mockResolvedValue(quota());
  vi.mocked(coachFlow).mockResolvedValue(result());
  vi.mocked(recordUsage).mockResolvedValue();
  vi.mocked(getAiObservabilityContext).mockResolvedValue(undefined);
  vi.mocked(flushAiObservability).mockResolvedValue();
});

describe("callable orchestration with a deterministic coach", () => {
  it.each([undefined, false])("skips PostHog when the current app consent is %s", async (analyticsConsent) => {
    await chatWithCoach.run(request({ ...input(), analyticsConsent }));
    expect(getAiObservabilityContext).not.toHaveBeenCalled();
    expect(flushAiObservability).not.toHaveBeenCalled();
  });

  it("uses the verified UID for server consent and flushes a failed turn", async () => {
    const aiObservability = { distinctId: "verified-user", traceId: "trace", sessionId: "session" };
    vi.mocked(getAiObservabilityContext).mockResolvedValue(aiObservability);
    const error = new Error("provider unavailable");
    vi.mocked(coachFlow).mockRejectedValue(error);
    await expect(chatWithCoach.run(request({ ...input(), uid: "victim", analyticsConsent: true, conversationId: "chat" }))).rejects.toBe(error);
    expect(getAiObservabilityContext).toHaveBeenCalledWith("verified-user", "chat");
    expect(coachFlow).toHaveBeenCalledWith(expect.any(Object), { context: { auth: { uid: "verified-user" }, prefs: input().prefs, usageMeter: expect.any(Object), aiObservability } });
    expect(flushAiObservability).toHaveBeenCalledOnce();
    expect(recordUsage).not.toHaveBeenCalled();
  });

  it("omits tracking context if stored consent is not granted", async () => {
    await chatWithCoach.run(request({ ...input(), analyticsConsent: true }));
    expect(getAiObservabilityContext).toHaveBeenCalledWith("verified-user", undefined);
    expect(coachFlow).toHaveBeenCalledWith(expect.any(Object), { context: { auth: { uid: "verified-user" }, prefs: input().prefs, usageMeter: expect.any(Object) } });
    expect(flushAiObservability).not.toHaveBeenCalled();
  });
  it.each([chatWithCoach, getUsagePercentage, ping])("authenticates before other work", async (callable) => {
    await expect(Promise.resolve().then(async (): Promise<unknown> => callable.run(request(null, "")))).rejects.toMatchObject({ code: "unauthenticated" });
    expect(checkQuota).not.toHaveBeenCalled();
    expect(coachFlow).not.toHaveBeenCalled();
  });

  it.each([null, {}, input().message, { ...input(), message: "" }, { ...input(), today: "2026-02-30" }])("validates %j before consuming rate tokens", async (data) => {
    await expect(chatWithCoach.run(request(data))).rejects.toMatchObject({ code: "invalid-argument" });
    expect(checkQuota).not.toHaveBeenCalled();
    expect(coachFlow).not.toHaveBeenCalled();
    expect(recordUsage).not.toHaveBeenCalled();
  });

  it.each(["quota", "rate_limit"] as const)("never calls the model or charges a %s refusal", async (reason) => {
    vi.mocked(checkQuota).mockResolvedValue({ ...quota(), allowed: false, reason });
    await expect(chatWithCoach.run(request())).rejects.toMatchObject({ code: "resource-exhausted", details: { reason } });
    expect(coachFlow).not.toHaveBeenCalled();
    expect(recordUsage).not.toHaveBeenCalled();
    expect(recordTurn).toHaveBeenCalledWith(expect.objectContaining({ outcome: reason, uid: "verified-user" }));
  });

  it("passes verified identity in context and charges the successful total before returning", async () => {
    const data = { ...input(), uid: "victim", tier: "max" };
    const response = await chatWithCoach.run(request(data));
    expect(checkQuota).toHaveBeenCalledWith("verified-user");
    expect(coachFlow).toHaveBeenCalledWith(input(), { context: { auth: { uid: "verified-user" }, prefs: input().prefs, usageMeter: expect.any(Object) } });
    expect(recordUsage).toHaveBeenCalledWith("verified-user", 900);
    expect(response).toEqual({ reply: "A useful reply", percentUsed: toPercentUsed(1000, 60000), tier: "free", resetsAt: "2026-12-01T00:00:00.000Z", activeUntil: null, billingPeriod: null });
    expect(vi.mocked(checkQuota).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(coachFlow).mock.invocationCallOrder[0]);
    expect(vi.mocked(recordUsage).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(recordTurn).mock.invocationCallOrder[0]);
    const serializedTelemetry = JSON.stringify(vi.mocked(recordTurn).mock.calls);
    expect(serializedTelemetry).not.toContain("Private message");
    expect(serializedTelemetry).not.toContain("A useful reply");
  });

  it("returns a proposed program and paid usage fields through the same contract as the usage endpoint", async () => {
    const paid = { ...quota(), tier: "max" as const, activeUntil: new Date("2027-01-01T00:00:00Z"), productId: "hercule_max_yearly" };
    const program = { name: "Plan", days: [{ isRestDay: true }] };
    vi.mocked(checkQuota).mockResolvedValue(paid);
    vi.mocked(coachFlow).mockResolvedValue({ ...result(), program });
    const chat = await chatWithCoach.run(request());
    const usage = await getUsagePercentage.run(request());
    expect(chat).toMatchObject({ ...usage, percentUsed: toPercentUsed(1000, paid.cap), program });
    expect(usage).toMatchObject({ tier: "max", activeUntil: "2027-01-01T00:00:00.000Z", billingPeriod: "yearly" });
    expect(checkQuota).toHaveBeenLastCalledWith("verified-user", expect.any(Date), { spendRateToken: false });
  });

  it("does not bill provider failures but logs the tokens they spent, without message text", async () => {
    vi.mocked(coachFlow).mockImplementation((async (_input: unknown, options: { context: { usageMeter: UsageMeter } }) => {
      const usage = { totalTokens: 100, inputTokens: 10, outputTokens: 5, thoughtsTokens: 85 };
      await options.context.usageMeter.middleware({ messages: [] }, async () => ({ usage }));
      throw new Error("Provider unavailable");
    }) as never);
    await expect(chatWithCoach.run(request())).rejects.toThrow("Provider unavailable");
    expect(recordUsage).not.toHaveBeenCalled();
    expect(recordTurn).toHaveBeenCalledWith({ uid: "verified-user", tier: "free", messageChars: 15, historyLength: 0, outcome: "error", model: "test-model", thinkingLevel: "minimal", totalTokens: 100, inputTokens: 10, outputTokens: 5, thoughtsTokens: 85 });
  });

  it("propagates metering failure and does not report success", async () => {
    vi.mocked(recordUsage).mockRejectedValue(new Error("Meter unavailable"));
    await expect(chatWithCoach.run(request())).rejects.toThrow("Meter unavailable");
    expect(recordTurn).not.toHaveBeenCalledWith(expect.objectContaining({ outcome: "ok" }));
  });

  it("does not generate or meter on a quota-storage failure", async () => {
    vi.mocked(checkQuota).mockRejectedValue(new Error("Firestore unavailable"));
    await expect(chatWithCoach.run(request())).rejects.toThrow("Firestore unavailable");
    expect(coachFlow).not.toHaveBeenCalled();
    expect(recordUsage).not.toHaveBeenCalled();
  });

  describe("streaming", () => {
    // The public type of run() has one argument; the SDK forwards both.
    const run = chatWithCoach.run as (request: CallableRequest, response?: CallableResponse) => Promise<unknown>;
    const streamingRequest = (data: unknown = input(), uid?: string) => ({ ...request(data, uid), acceptsStreaming: true }) as CallableRequest;
    const responseWith = (sendChunk: CallableResponse["sendChunk"]): CallableResponse => ({ sendChunk, signal: new AbortController().signal });
    const thinking = { type: "status", step: "thinking" } as const;
    const text = { type: "text", text: "A useful reply" } as const;
    const streamTurn = () => vi.mocked(coachFlow).mockImplementation((async (_input: unknown, options: { onChunk: (chunk: unknown) => void }) => {
      options.onChunk(thinking);
      options.onChunk(text);
      return result();
    }) as never);

    it("forwards chunks in order and returns the same final response", async () => {
      const plain = await chatWithCoach.run(request());
      streamTurn();
      const sendChunk = vi.fn().mockResolvedValue(true);
      expect(await run(streamingRequest(), responseWith(sendChunk))).toEqual(plain);
      expect(sendChunk.mock.calls).toEqual([[thinking], [text]]);
    });

    it("declares the content type before the first chunk, so iOS does not hold the stream back", async () => {
      streamTurn();
      const setHeader = vi.fn();
      const sendChunk = vi.fn().mockResolvedValue(true);
      const withResponse = (headersSent: boolean) => ({ ...streamingRequest(), rawRequest: { res: { headersSent, setHeader } } }) as unknown as CallableRequest;

      await run(withResponse(false), responseWith(sendChunk));
      expect(setHeader).toHaveBeenCalledWith("Content-Type", expect.stringContaining("text/event-stream"));
      expect(setHeader.mock.invocationCallOrder[0]).toBeLessThan(sendChunk.mock.invocationCallOrder[0]);

      setHeader.mockClear();
      await run(withResponse(true), responseWith(sendChunk));
      vi.mocked(coachFlow).mockResolvedValue(result());
      await run({ ...withResponse(false), acceptsStreaming: false } as CallableRequest);
      expect(setHeader).not.toHaveBeenCalled();
    });

    it("does not stream to a client that did not ask for it", async () => {
      const sendChunk = vi.fn();
      await run({ ...request(), acceptsStreaming: false } as CallableRequest, responseWith(sendChunk));
      await run(streamingRequest());
      for (const [, options] of vi.mocked(coachFlow).mock.calls) {
        expect(options).toEqual({ context: { auth: { uid: "verified-user" }, prefs: input().prefs, usageMeter: expect.any(Object) } });
        expect(options).not.toHaveProperty("onChunk");
      }
      expect(sendChunk).not.toHaveBeenCalled();
    });

    it("sends nothing when a turn is refused", async () => {
      streamTurn();
      const sendChunk = vi.fn();
      const response = responseWith(sendChunk);
      await expect(run(streamingRequest(input(), ""), response)).rejects.toMatchObject({ code: "unauthenticated" });
      await expect(run(streamingRequest({}), response)).rejects.toMatchObject({ code: "invalid-argument" });
      for (const reason of ["quota", "rate_limit"] as const) {
        vi.mocked(checkQuota).mockResolvedValue({ ...quota(), allowed: false, reason });
        await expect(run(streamingRequest(), response)).rejects.toMatchObject({ code: "resource-exhausted" });
      }
      expect(sendChunk).not.toHaveBeenCalled();
    });

    it.each([
      ["rejects", () => Promise.reject(new Error("socket closed"))],
      ["throws", () => { throw new Error("socket closed"); }],
    ])("finishes and bills the turn when sendChunk %s", async (_name, fail) => {
      streamTurn();
      const unhandled = vi.fn();
      process.on("unhandledRejection", unhandled);
      try {
        await expect(run(streamingRequest(), responseWith(fail))).resolves.toMatchObject({ reply: "A useful reply" });
        // Unhandled rejections surface only after the microtask queue drains.
        await new Promise((resolve) => setImmediate(resolve));
      } finally {
        process.off("unhandledRejection", unhandled);
      }
      expect(unhandled).not.toHaveBeenCalled();
      expect(recordUsage).toHaveBeenCalledWith("verified-user", 900);
      expect(recordTurn).toHaveBeenCalledWith(expect.objectContaining({ outcome: "ok" }));
    });
  });
});
