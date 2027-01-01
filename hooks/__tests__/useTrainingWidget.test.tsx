import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { useTrainingWidget, widgetMonths } from "@/hooks/useTrainingWidget";
import { getExerciseLogsByMonth } from "@/lib/firebase/exercise";
import { showInWidgets } from "@/lib/trainingWidget";
import { EMPTY_WIDGETS } from "@/widgets/types";
import { renderHook, waitFor } from "@testing-library/react-native";

let mockUser: { uid: string } | null = { uid: "u1" };
let mockTheme = "light";
let mockPending: { log: { date: string } }[] = [];

jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: mockUser }),
}));
jest.mock("@/hooks/useColorScheme", () => ({ useColorScheme: () => mockTheme }));
jest.mock("@/hooks/usePendingExercises", () => ({
  usePendingExercises: () => mockPending,
}));
jest.mock("@/lib/trainingWidget", () => ({ showInWidgets: jest.fn() }));
jest.mock("@/lib/dateUtils", () => ({
  ...jest.requireActual("@/lib/dateUtils"),
  getTodayString: () => "2026-12-31",
}));
jest.mock("@/lib/firebase/exercise", () => ({
  getExerciseLogsByMonth: jest.fn(async (month: string) => ({
    logs: [],
    uniqueDates: month === "2026-12" ? ["2026-12-29"] : [],
  })),
}));
jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: jest.fn(async () => [{ id: "push", label: "💪" }]),
  getAllLabelsFromMonth: jest.fn(async (month: string) =>
    month === "2026-12"
      ? [
          { date: "2026-12-29", labelId: "push" },
          { date: "2026-12-30", labelId: "deleted" },
        ]
      : [],
  ),
}));
jest.mock("@/lib/firebase/streaks", () => ({ getStreak: jest.fn(async () => 6) }));

const show = jest.mocked(showInWidgets);
const renderWidget = () =>
  renderHook(() => useTrainingWidget(), {
    wrapper: queryWrapper(createTestQueryClient()),
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = { uid: "u1" };
  mockPending = [];
  mockTheme = "light";
});

test("reads every month that the grid can reach", () => {
  expect(widgetMonths("2026-12-31")).toEqual([
    "2026-09",
    "2026-10",
    "2026-11",
    "2026-12",
  ]);
  expect(widgetMonths("2027-01-05")).toEqual([
    "2026-09",
    "2026-10",
    "2026-11",
    "2026-12",
    "2027-01",
  ]);
});

test("shows trained days, label symbols and the streak", async () => {
  await renderWidget();

  await waitFor(() => expect(show).toHaveBeenCalledTimes(1));
  expect(show.mock.calls[0][0]).toMatchObject({
    trainedDates: ["2026-12-29"],
    symbols: { "2026-12-29": "💪" },
    streakWeeks: 6,
  });
});

test("counts an exercise that is not sent yet", async () => {
  mockPending = [{ log: { date: "2026-12-31" } }];

  await renderWidget();

  await waitFor(() => expect(show).toHaveBeenCalled());
  expect(show.mock.calls[0][0].trainedDates).toEqual([
    "2026-12-29",
    "2026-12-31",
  ]);
});

test("empties the widget when nobody is signed in", async () => {
  mockUser = null;

  await renderWidget();

  await waitFor(() => expect(show).toHaveBeenCalledWith(EMPTY_WIDGETS));
  expect(getExerciseLogsByMonth).not.toHaveBeenCalled();
});

test("keeps what the widget shows when a request fails", async () => {
  jest.mocked(getExerciseLogsByMonth).mockRejectedValueOnce(new Error("offline"));

  await renderWidget();
  await waitFor(() => expect(getExerciseLogsByMonth).toHaveBeenCalledTimes(4));

  expect(show).not.toHaveBeenCalled();
});

test("draws the widget again when the theme changes", async () => {
  const { rerender } = await renderWidget();
  await waitFor(() => expect(show).toHaveBeenCalledTimes(1));

  mockTheme = "dark";
  await rerender({});

  expect(show).toHaveBeenCalledTimes(2);
});
