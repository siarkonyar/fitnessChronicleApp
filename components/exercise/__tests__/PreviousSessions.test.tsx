/** The last sessions of one exercise, three at a time. */
import PreviousSessions from "@/components/exercise/PreviousSessions";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import React from "react";

const mockGetLatest = jest.fn();
const mockGetNames = jest.fn();
const mockHandleQueryError = jest.fn();

jest.mock("@/lib/firebase/exercise", () => ({
  getLatestExercisesByName: (names: string[], count: number) =>
    mockGetLatest(names, count),
  getAllExerciseNames: () => mockGetNames(),
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleQueryError: mockHandleQueryError,
    handleMutationError: jest.fn(),
  }),
}));
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));
jest.mock("@/lib/offlineStorage", () => ({}));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

/** Logged on the given days of December 2025, the last day first. */
const logsOn = (days: number[], activity = "barbell row") =>
  days.map((day) => ({
    id: `log-${day}`,
    date: `2025-12-${String(day).padStart(2, "0")}`,
    activity,
    sets: [{ measure: "kg", setType: "normal", value: "60", reps: "9-10" }],
  }));

/** Answers as the backend does, with at most as many as asked for. */
const store = (logs: ReturnType<typeof logsOn>) =>
  mockGetLatest.mockImplementation((names: string[], count: number) =>
    Promise.resolve(
      logs.filter((log) => names.includes(log.activity)).slice(0, count),
    ),
  );

const show = (props: { title?: string; onCopy?: jest.Mock } = {}) =>
  render(<PreviousSessions title="Barbell Row" {...props} />, {
    wrapper: queryWrapper(createTestQueryClient()),
  });

const dates = () =>
  screen.queryAllByText(/ December 2025$/).map((node) => node.props.children);
const viewMore = () => screen.queryByRole("button", { name: "View more" });

beforeEach(() => {
  mockGetNames.mockResolvedValue([]);
});

afterEach(() => {
  jest.clearAllMocks();
});

test("shows three sessions with their dates, and reads one more", async () => {
  store(logsOn([21, 17, 14, 10, 7]));
  await show();

  expect(await screen.findByText("Sun, 21 December 2025")).toBeTruthy();
  expect(dates()).toEqual([
    "Sun, 21 December 2025",
    "Wed, 17 December 2025",
    "Sun, 14 December 2025",
  ]);
  expect(viewMore()).toBeTruthy();
  expect(mockGetLatest.mock.calls).toEqual([
    [expect.arrayContaining(["barbell row"]), 4],
  ]);
});

test("adds three more at a time, until there are none left", async () => {
  store(logsOn([21, 17, 14, 10, 7, 3, 1]));
  await show();

  await fireEvent.press(await screen.findByText("View more"));
  expect(await screen.findByText("Wed, 3 December 2025")).toBeTruthy();
  expect(dates()).toHaveLength(6);
  expect(mockGetLatest).toHaveBeenLastCalledWith(
    expect.arrayContaining(["barbell row"]),
    7,
  );

  await fireEvent.press(await screen.findByText("View more"));
  expect(await screen.findByText("Mon, 1 December 2025")).toBeTruthy();
  expect(dates()).toHaveLength(7);
  expect(viewMore()).toBeNull();
});

test("has nothing more to view with three sessions", async () => {
  store(logsOn([21, 17, 14]));
  await show();

  expect(await screen.findByText("Sun, 14 December 2025")).toBeTruthy();
  expect(viewMore()).toBeNull();
});

test("keeps the sessions when loading more fails, and tries again", async () => {
  const logs = logsOn([21, 17, 14, 10, 7]);
  store(logs);
  await show();
  await screen.findByText("View more");

  mockGetLatest.mockRejectedValueOnce(new Error("unavailable"));
  await fireEvent.press(screen.getByText("View more"));
  expect(mockHandleQueryError).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Sun, 21 December 2025")).toBeTruthy();

  await fireEvent.press(screen.getByText("View more"));
  expect(await screen.findByText("Sun, 7 December 2025")).toBeTruthy();
  expect(viewMore()).toBeNull();
});

test("starts again with three for another exercise", async () => {
  store([...logsOn([21, 17, 14, 10]), ...logsOn([9, 8, 6, 5], "squat")]);
  const view = await show();
  await fireEvent.press(await screen.findByText("View more"));
  await screen.findByText("Wed, 10 December 2025");

  await view.rerender(<PreviousSessions title="Squat" />);

  expect(await screen.findByText("Tue, 9 December 2025")).toBeTruthy();
  expect(dates()).toHaveLength(3);
});

test("shows nothing for an exercise that was never logged", async () => {
  store([]);
  await show();

  await waitFor(() => expect(screen.toJSON()).toBeNull());
});

test("shows nothing but reports it when the first load fails", async () => {
  mockGetLatest.mockRejectedValue(new Error("unavailable"));
  await show();

  await waitFor(() => expect(screen.toJSON()).toBeNull());
  expect(mockHandleQueryError).toHaveBeenCalled();
});

test.each(["Barbell Row", "barbell ROW"])(
  "finds sessions that were saved as %s",
  async (stored) => {
    mockGetNames.mockResolvedValue([{ id: "n1", name: stored }]);
    store(logsOn([21], stored));
    await show();

    expect(await screen.findByText("Sun, 21 December 2025")).toBeTruthy();
  },
);

test("finds the usual forms when the names cannot be loaded", async () => {
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
  mockGetNames.mockRejectedValue(new Error("unavailable"));
  store(logsOn([21], "Barbell Row"));
  await show();

  expect(await screen.findByText("Sun, 21 December 2025")).toBeTruthy();
});

test("offers to copy only where the page takes a copy", async () => {
  const logs = logsOn([21]);
  store(logs);
  const view = await show();
  await screen.findByText("Sun, 21 December 2025");
  const hidden = { includeHiddenElements: true };
  expect(screen.queryByText("Copy", hidden)).toBeNull();
  await view.unmount();

  const onCopy = jest.fn();
  await show({ onCopy });
  await fireEvent.press(await screen.findByText("60 kg"));

  expect(onCopy).toHaveBeenCalledWith(logs[0]);
});
