import ExerciseLogByDate from "@/components/calendar/ExerciseLogByDate";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { createDragSignal } from "@/hooks/useDragSignal";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import React from "react";

jest.mock("@/lib/dateUtils", () => ({
  ...jest.requireActual("@/lib/dateUtils"),
  getTodayString: () => "2026-10-26",
}));
jest.mock("@/lib/firebase/exercise", () => ({
  getExerciseLogByDate: async () => [],
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({ handleQueryError: jest.fn() }),
}));
let mockPending: unknown[] = [];
jest.mock("@/hooks/usePendingExercises", () => ({
  usePendingExercises: () => mockPending,
}));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("@/components/calendar/DateLabelAssignment", () => () => null);
jest.mock("@/components/exercise/ExerciseCard", () => () => null);
jest.mock("@/components/modals/ShareDayModal", () => () => null);
jest.mock("@/components/ShareWorkoutButton", () => () => null);

function renderDay(selectedDate: string) {
  return render(
    <ExerciseLogByDate
      selectedDate={selectedDate}
      scrollRef={{ current: null }}
      dragSignal={createDragSignal()}
      coveredTop={0}
    />,
    { wrapper: queryWrapper(createTestQueryClient()) },
  );
}

test("offers exercise logging for an empty today", async () => {
  await renderDay("2026-10-26");
  await screen.findByText("No exercises logged yet");
  await fireEvent.press(screen.getByText("Log Exercise"));
  expect(router.push).toHaveBeenCalledWith("/(screens)/logExercise");
});

test.each([
  ["2026-10-25", "There are no workout entries for this day."],
  ["2026-10-27", "You can log exercises when this day arrives."],
])("explains the empty log on %s without a logging action", async (date, message) => {
  await renderDay(date);
  await screen.findByText(message);
  expect(screen.getByText("No exercises logged")).toBeTruthy();
  expect(screen.queryByText("Log Exercise")).toBeNull();
});

test("shows an exercise that is only on this phone, and says so", async () => {
  const log = { activity: "Row", date: "2026-10-26", sets: [] };
  mockPending = [{ id: "log-1", loggedAt: "", log }];
  await render(
    <ExerciseLogByDate
      selectedDate="2026-10-26"
      scrollRef={{ current: null }}
      dragSignal={createDragSignal()}
      coveredTop={0}
    />,
    { wrapper: queryWrapper(createTestQueryClient()) },
  );

  expect(await screen.findByText(/^Not saved online yet/)).toBeTruthy();
  expect(screen.queryByText("No exercises logged yet")).toBeNull();
  mockPending = [];
});
