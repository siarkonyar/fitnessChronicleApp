import { describe, expect, it } from "vitest";
import { GenerateResponseChunk } from "genkit";

import { createTurnProgress, type TurnProgress } from "../../src/ai/progress.js";
import { CoachChunkSchema, type CoachChunk } from "../../src/types.js";

const chunk = (content: unknown[], role: "model" | "tool" = "model") =>
  new GenerateResponseChunk({ content } as never, { index: 0, role, previousChunks: [] });
const toolDone = chunk([{ toolResponse: { name: "getLabels", output: { labels: ["secret"] } } }, { text: "secret" }], "tool");
const thinking = { type: "status", step: "thinking" };
const record = (run: (progress: TurnProgress) => void) => {
  const sent: CoachChunk[] = [];
  run(createTurnProgress((item) => sent.push(item)));
  sent.forEach((item) => CoachChunkSchema.parse(item));
  return sent;
};

describe("coach progress", () => {
  it("forwards text deltas in order and drops empty ones", () => {
    expect(record(({ onChunk }) => {
      onChunk(chunk([{ text: "Hel" }, { text: "" }]));
      onChunk(chunk([{ text: "lo" }]));
    })).toEqual([{ type: "text", text: "Hel" }, { type: "text", text: "lo" }]);
  });

  it("never forwards reasoning, tool requests, or tool output", () => {
    expect(record(({ onChunk }) => {
      onChunk(chunk([{ reasoning: "secret" }, { custom: { secret: true } }, { toolRequest: { name: "getLabels", input: { secret: true } } }]));
      onChunk(toolDone);
    })).toEqual([thinking]);
  });

  it("returns to thinking after a tool round, which also discards the preamble", () => {
    expect(record(({ onChunk, reportStep }) => {
      reportStep({ step: "thinking" });
      onChunk(chunk([{ text: "Let me look." }]));
      reportStep({ step: "readingLabels" });
      reportStep({ step: "readingPrograms" });
      onChunk(toolDone);
      onChunk(chunk([{ text: "Answer" }]));
    })).toEqual([
      thinking, { type: "text", text: "Let me look." },
      { type: "status", step: "readingLabels" }, { type: "status", step: "readingPrograms" },
      thinking, { type: "text", text: "Answer" },
    ]);
  });

  it("skips an identical status unless text came between", () => {
    expect(record(({ onChunk, reportStep }) => {
      reportStep({ step: "thinking" });
      onChunk(toolDone);
      onChunk(chunk([{ text: "Once more." }]));
      onChunk(toolDone);
    })).toEqual([thinking, { type: "text", text: "Once more." }, thinking]);
  });

  it("sends a second read of a different range", () => {
    expect(record(({ reportStep }) => {
      reportStep({ step: "readingWorkouts", startDate: "2026-09-01", endDate: "2026-09-30" });
      reportStep({ step: "readingWorkouts", startDate: "2026-08-01", endDate: "2026-08-31" });
    })).toHaveLength(2);
  });
});
