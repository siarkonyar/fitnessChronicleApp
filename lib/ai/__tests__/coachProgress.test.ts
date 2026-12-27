import {
  applyCoachChunk,
  describeCoachStep,
  EMPTY_PROGRESS,
  parseCoachChunk,
  toStepRows,
  type CoachChunk,
} from "../coachProgress";

const TODAY = "2026-12-27";

describe("parseCoachChunk", () => {
  test("keeps a step whose dates it cannot read, without the dates", () => {
    const chunk = parseCoachChunk({ type: "status", step: "readingWorkouts", startDate: "2026-02-30" });

    expect(chunk).toMatchObject({ type: "status", step: "readingWorkouts" });
    expect(describeCoachStep(chunk as never, TODAY)).toBe("Reading your workouts");
  });

  test.each([null, "text", {}, { type: "status", step: "new" }, { type: "text" }])(
    "ignores %j",
    (value) => expect(parseCoachChunk(value)).toBeNull(),
  );
});

describe("applyCoachChunk", () => {
  test("a new step discards the preamble written before it", () => {
    const chunks: CoachChunk[] = [
      { type: "status", step: "thinking" },
      { type: "text", text: "Let me check." },
      { type: "status", step: "readingLabels" },
      { type: "text", text: "You train " },
      { type: "text", text: "legs." },
    ];

    expect(chunks.reduce(applyCoachChunk, EMPTY_PROGRESS)).toEqual({
      steps: [{ step: "thinking" }, { step: "readingLabels" }],
      text: "You train legs.",
    });
    expect(EMPTY_PROGRESS).toEqual({ steps: [], text: "" });
  });
});

describe("describeCoachStep", () => {
  test.each([
    ["2026-12-01", "2026-12-27", "Reading your workouts, 1 Dec – 27 Dec"],
    ["2026-12-27", "2026-12-27", "Reading your workouts, 27 Dec"],
    ["2025-12-27", "2026-12-27", "Reading your workouts, 27 Dec 2025 – 27 Dec 2026"],
  ])("names the dates it reads, %s to %s", (startDate, endDate, expected) => {
    expect(describeCoachStep({ step: "readingWorkouts", startDate, endDate }, TODAY)).toBe(expected);
  });

  test.each(["thinking", "readingLabels", "readingPrograms", "buildingProgram"] as const)(
    "has words for %s",
    (step) => expect(describeCoachStep({ step }, TODAY)).toMatch(/^[A-Z]/),
  );
});

describe("toStepRows", () => {
  const rows = (...steps: Parameters<typeof describeCoachStep>[0]["step"][]) =>
    toStepRows(steps.map((step) => ({ step })), TODAY).map(({ label, isRunning }) => [label, isRunning]);

  test("tools requested together all run until the coach thinks again", () => {
    expect(rows("thinking", "readingLabels", "readingPrograms")).toEqual([
      ["Thinking about your question", false],
      ["Checking your workout labels", true],
      ["Looking at your programs", true],
    ]);
    expect(rows("thinking", "readingLabels", "readingPrograms", "thinking")).toEqual([
      ["Thinking about your question", false],
      ["Checking your workout labels", false],
      ["Looking at your programs", false],
      ["Working out your answer", true],
    ]);
  });

  test("hides a later thinking step once it is over", () => {
    expect(rows("thinking", "readingLabels", "thinking", "buildingProgram").map(([label]) => label)).toEqual([
      "Thinking about your question",
      "Checking your workout labels",
      "Putting your program together",
    ]);
  });
});
