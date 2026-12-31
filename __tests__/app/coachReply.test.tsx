/** The coach's side of the chat, from its first step to the finished reply. */
import CoachReply from "@/components/ai/CoachReply";
import { HURRIED_TOOL_MS, MONTH_MS, TOOL_MS } from "@/hooks/usePacedSteps";
import type { CoachStep } from "@/lib/ai/coachProgress";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import { Text } from "react-native";


jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("@/lib/dateUtils", () => ({
  ...jest.requireActual("@/lib/dateUtils"),
  getTodayString: () => "2026-12-27",
}));
jest.mock("@/hooks/useTrainingDays", () => ({
  useTrainedDates: () => new Set(["2026-12-02"]),
  useDaySymbols: () => new Map([["2026-12-02", "P"]]),
}));
jest.mock("@/components/ai/scenes/ProgramsScene", () => {
  const { View } = jest.requireActual("react-native");
  return { ProgramsScene: () => <View testID="programs-scene" /> };
});

const READ: CoachStep = {
  step: "readingWorkouts",
  startDate: "2026-12-01",
  endDate: "2026-12-27",
};
const REPLY = "You trained once this month, on a push day.";
const HIDDEN = { includeHiddenElements: true };

const reply = (steps: CoachStep[], text = "", isFinished = false) => (
  <CoachReply steps={steps} text={text} isFinished={isFinished}>
    <Text>program</Text>
  </CoachReply>
);

const pass = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
});

test("says the message is being sent until the server reports a step", async () => {
  await render(reply([]));

  expect(screen.getByText("Sending your message")).toBeTruthy();
});

test("lists the steps and announces the running one", async () => {
  await render(reply([{ step: "thinking" }, READ]));

  expect(screen.getByText("Thinking about your question")).toBeTruthy();
  expect(screen.getByLabelText("Reading your workouts, 1 Dec – 27 Dec")).toBeTruthy();
});

test("keeps a tool on screen long enough to be seen", async () => {
  const view = await render(reply([]));
  await view.rerender(reply([READ, { step: "readingPrograms" }]));
  await pass(1);

  expect(screen.getByTestId("calendar-scene", HIDDEN)).toBeTruthy();
  expect(screen.queryByTestId("programs-scene", HIDDEN)).toBeNull();

  await pass(TOOL_MS);

  expect(screen.getByTestId("programs-scene", HIDDEN)).toBeTruthy();
});

test("leaves out a pause between two tools that is over already", async () => {
  const view = await render(reply([READ]));
  await view.rerender(reply([READ, { step: "thinking" }, { step: "readingPrograms" }]));
  await pass(TOOL_MS);

  expect(screen.getByLabelText("Looking at your programs")).toBeTruthy();
});

test("leafs through a long range up to its latest month", async () => {
  await render(reply([{ ...READ, startDate: "2026-01-01" }]));
  expect(screen.getByText("October", HIDDEN)).toBeTruthy();

  for (let month = 0; month < 5; month++) await pass(1500);

  expect(screen.getByText("December", HIDDEN)).toBeTruthy();
});

test("leafs through every month even when the tools and the reply are quick", async () => {
  const view = await render(reply([]));
  await view.rerender(
    reply(
      [
        { ...READ, startDate: "2026-01-01" },
        { step: "readingLabels" },
        { step: "thinking" },
      ],
      REPLY,
      true,
    ),
  );
  await pass(1);
  for (let month = 0; month < 2; month++) await pass(MONTH_MS);

  expect(screen.getByText("December", HIDDEN)).toBeTruthy();
  expect(screen.queryByText("Checking your workout labels")).toBeNull();

  await pass(MONTH_MS);
  expect(screen.getByText("Checking your workout labels")).toBeTruthy();

  await pass(HURRIED_TOOL_MS);
  await pass(1);
  await pass(5000);
  expect(screen.getByText(REPLY)).toBeTruthy();
});

test("ticks a finished tool while the next one is still being shown", async () => {
  const view = await render(reply([]));
  await view.rerender(
    reply([READ, { step: "readingPrograms" }, { step: "thinking" }]),
  );
  await pass(1);
  await pass(TOOL_MS);

  expect(screen.getByLabelText("Looking at your programs")).toBeTruthy();
});

test("the card being built takes the place of its line", async () => {
  await render(reply([{ step: "thinking" }, { step: "buildingProgram" }]));

  expect(screen.getByTestId("build-scene", HIDDEN)).toBeTruthy();
  expect(screen.queryByText("Putting your program together")).toBeNull();
  expect(screen.getByLabelText("Putting your program together")).toBeTruthy();
});

test("types the reply out below the last training days", async () => {
  const view = await render(reply([READ, { step: "thinking" }]));
  await view.rerender(reply([READ, { step: "thinking" }], REPLY));
  await pass(120);

  expect(screen.getByLabelText("Your training days, 1 Dec – 27 Dec")).toBeTruthy();
  expect(screen.getByLabelText("The coach is writing")).toBeTruthy();
  expect(screen.queryByText(REPLY, { exact: false })).toBeNull();

  await pass(5000);

  expect(screen.getByText(REPLY, { exact: false })).toBeTruthy();
  // More may come, so it cannot be reported yet.
  expect(screen.queryByLabelText("Report this answer")).toBeNull();
  expect(screen.queryByText("program")).toBeNull();
});

test("fills the row with bars and drops the dates once the reply is finished", async () => {
  const layout = (width: number) =>
    fireEvent(screen.getByTestId("training-bars"), "layout", {
      nativeEvent: { layout: { width } },
    });
  const view = await render(reply([READ, { step: "thinking" }]));
  await view.rerender(reply([READ, { step: "thinking" }], REPLY, true));
  await pass(120);
  await layout(277);

  expect(screen.getByText("1 Dec – 27 Dec")).toBeTruthy();
  expect(screen.getByTestId("training-bars").children).toHaveLength(28);

  await pass(5000);
  await layout(377);

  expect(screen.queryByText("1 Dec – 27 Dec")).toBeNull();
  expect(screen.getByTestId("training-bars").children).toHaveLength(38);
});

test("shows the program and the report button once a finished reply is typed", async () => {
  const view = await render(reply([{ step: "thinking" }]));
  await view.rerender(reply([{ step: "thinking" }], REPLY, true));
  await pass(60);

  expect(screen.queryByText("program")).toBeNull();

  await pass(5000);

  expect(screen.getByText(REPLY)).toBeTruthy();
  expect(screen.getByText("program")).toBeTruthy();
  expect(screen.getByLabelText("Report this answer")).toBeTruthy();
});

test("goes back to the steps when text turns out to be from before a tool", async () => {
  const view = await render(reply([{ step: "thinking" }], "Let me check."));
  await pass(1000);
  await view.rerender(reply([{ step: "thinking" }, { step: "readingLabels" }]));
  await pass(1);

  expect(screen.queryByText("Let me check.", { exact: false })).toBeNull();
  expect(screen.getByText("Checking your workout labels")).toBeTruthy();
});
