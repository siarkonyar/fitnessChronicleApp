import ExerciseLogByDate from "@/components/calendar/ExerciseLogByDate";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { createDragSignal } from "@/hooks/useDragSignal";
import { invalidateExerciseLists } from "@/lib/queries/exercise";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import React from "react";

const mockGetLogs = jest.fn();
jest.mock("@/lib/dateUtils", () => ({
  ...jest.requireActual("@/lib/dateUtils"),
  getTodayString: () => "2026-10-26",
}));
jest.mock("@/lib/firebase/exercise", () => ({
  getExerciseLogByDate: () => mockGetLogs(),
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
jest.mock("@/components/exercise/ExerciseCard", () => {
  const { Text } = jest.requireActual("react-native");
  const Card = ({ exercise }: { exercise: { activity: string } }) => (
    <Text>{exercise.activity}</Text>
  );
  return Card;
});
jest.mock("@/components/modals/ShareDayModal", () => () => null);
jest.mock("@/components/ShareWorkoutButton", () => () => null);

const TODAY = "2026-10-26";
const logOf = (activity: string) => ({
  id: activity,
  date: TODAY,
  activity,
  sets: [],
  createdAt: new Date(0),
});

beforeEach(() => mockGetLogs.mockResolvedValue([]));

function renderDay(selectedDate: string, client = createTestQueryClient()) {
  return render(
    <ExerciseLogByDate
      selectedDate={selectedDate}
      scrollRef={{ current: null }}
      dragSignal={createDragSignal()}
      coveredTop={0}
    />,
    { wrapper: queryWrapper(client) },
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

test("does not call a day empty that could not be read", async () => {
  mockGetLogs.mockRejectedValueOnce(new Error("unreadable"));
  await renderDay(TODAY);
  await screen.findByText("Exercises not loaded");
  expect(screen.queryByText("No exercises logged yet")).toBeNull();

  mockGetLogs.mockResolvedValue([logOf("squat")]);
  await fireEvent.press(screen.getByRole("button", { name: "Try again" }));

  expect(await screen.findByText("squat")).toBeTruthy();
});

test("does not trust an older empty answer once a reload fails", async () => {
  const client = createTestQueryClient();
  await renderDay(TODAY, client);
  await screen.findByText("No exercises logged yet");

  mockGetLogs.mockRejectedValue(new Error("unavailable"));
  await act(async () => invalidateExerciseLists(client, TODAY));

  expect(await screen.findByText("Exercises not loaded")).toBeTruthy();
});

describe("a log saved while the calendar is hidden", () => {
  /** As in the app, where a list counts as fresh for a while. */
  function freshClient() {
    const client = createTestQueryClient();
    const { queries, ...defaults } = client.getDefaultOptions();
    client.setDefaultOptions({
      ...defaults,
      queries: { ...queries, staleTime: Infinity, gcTime: Infinity },
    });
    return client;
  }

  test("is there as soon as the calendar opens again", async () => {
    const client = freshClient();
    mockGetLogs.mockResolvedValue([logOf("squat")]);
    const { unmount } = await renderDay(TODAY, client);
    await screen.findByText("squat");
    // A hidden tab stops its effects, so its queries have no observers.
    await unmount();

    mockGetLogs.mockResolvedValue([logOf("squat"), logOf("row")]);
    await act(async () => invalidateExerciseLists(client, TODAY));
    await renderDay(TODAY, client);

    expect(screen.getByText("row")).toBeTruthy();
    client.clear();
  });

  test("is not lost to a reload that began before it", async () => {
    const client = freshClient();
    mockGetLogs.mockResolvedValue([logOf("squat")]);
    const { unmount } = await renderDay(TODAY, client);
    await screen.findByText("squat");

    let finishOldReload = (_logs: unknown) => {};
    mockGetLogs.mockReturnValueOnce(
      new Promise((resolve) => {
        finishOldReload = resolve;
      }),
    );
    void client.refetchQueries({ queryKey: ["exerciseLogs", TODAY] });
    await unmount();
    mockGetLogs.mockResolvedValue([logOf("squat"), logOf("row")]);
    await act(async () => invalidateExerciseLists(client, TODAY));
    await act(async () => finishOldReload([logOf("squat")]));
    await renderDay(TODAY, client);

    await waitFor(() => expect(screen.getByText("row")).toBeTruthy());
    client.clear();
  });

  test("is not lost to a first load that began before it", async () => {
    const client = freshClient();
    let finishFirstLoad = (_logs: unknown) => {};
    mockGetLogs.mockReturnValueOnce(
      new Promise((resolve) => {
        finishFirstLoad = resolve;
      }),
    );
    const { unmount } = await renderDay(TODAY, client);
    await unmount();

    mockGetLogs.mockResolvedValue([logOf("row")]);
    await act(async () => invalidateExerciseLists(client, TODAY));
    await act(async () => finishFirstLoad([]));
    await renderDay(TODAY, client);

    await waitFor(() => expect(screen.getByText("row")).toBeTruthy());
    client.clear();
  });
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
