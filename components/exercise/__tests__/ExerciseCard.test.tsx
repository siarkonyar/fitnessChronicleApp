/** The card of one exercise: its head, set rows, notes and actions. */
import ExerciseCard, {
  type ExerciseCardProps,
} from "@/components/exercise/ExerciseCard";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { queryKeys } from "@/constants/QueryKeys";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { isPageCovered } from "@/lib/pageCover";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { router } from "expo-router";
import React from "react";
import { Alert, type AlertButton } from "react-native";

const mockDeleteLog = jest.fn();
const mockDeleteOffline = jest.fn();
const mockLogEvent = jest.fn();
const mockHandleMutationError = jest.fn();
let mockScheme: "light" | "dark" = "light";

jest.mock("@/hooks/useColorScheme", () => ({
  useColorScheme: () => mockScheme,
}));

jest.mock("@/lib/firebase/exercise", () => ({
  deleteExerciseLog: (id: string) => mockDeleteLog(id),
}));
jest.mock("@/lib/offlineStorage", () => ({
  deleteOfflineExercise: (id: string) => mockDeleteOffline(id),
}));
jest.mock("@/lib/analytics/client", () => ({
  logEvent: (...args: unknown[]) => mockLogEvent(...args),
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleQueryError: jest.fn(),
    handleMutationError: mockHandleMutationError,
  }),
}));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const COPY_LABEL = "Copy this exercise into Log Exercise";

const exercise: ExerciseCardProps["exercise"] = {
  id: "log-1",
  date: "2026-10-20",
  activity: "barbell row",
  notes: "Slow on the way down",
  sets: [
    { measure: "kg", setType: "warmup", value: "40", reps: "12-15" },
    { measure: "kg", setType: "normal", value: "60", reps: "9-10" },
    { measure: "kg", setType: "normal", value: "62.5", reps: "8" },
  ],
};

const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);

let client = createTestQueryClient();
const show = (props: Partial<ExerciseCardProps> = {}) => {
  client = createTestQueryClient();
  return render(<ExerciseCard exercise={exercise} {...props} />, {
    wrapper: queryWrapper(client),
  });
};

/** The buttons of the delete alert that is open. */
const alertButtons = () => alert.mock.calls[0][2] as AlertButton[];

beforeEach(() => {
  mockDeleteLog.mockResolvedValue(undefined);
  mockDeleteOffline.mockResolvedValue(undefined);
});

afterEach(() => {
  mockScheme = "light";
  jest.clearAllMocks();
});

test("shows the name in title case, without an order number", async () => {
  await show();

  expect(screen.getByText("Barbell Row")).toBeTruthy();
  expect(screen.queryByText("1.")).toBeNull();
});

test("shows each set with its mark, value, unit and reps", async () => {
  await show();

  expect(screen.getAllByTestId("set-row")).toHaveLength(3);
  for (const text of ["W", "1", "2"])
    expect(screen.getByText(text)).toBeTruthy();
  expect(screen.getByText("40 kg")).toBeTruthy();
  expect(screen.getByText("12–15 reps")).toBeTruthy();
  expect(screen.getByText("62.5 kg")).toBeTruthy();
  expect(screen.getByText("8 reps")).toBeTruthy();
});

test("puts the reps in the value's place when a set has no value", async () => {
  await show({
    exercise: {
      ...exercise,
      sets: [{ measure: "kg", setType: "normal", reps: "9-10" }],
    },
  });

  expect(screen.getByText("9–10 reps")).toBeTruthy();
  expect(screen.queryByText(/kg/)).toBeNull();
});

test.each([
  ["time", "90", "90 s"],
  ["distance", "5", "5 km"],
  ["steps", "8000", "8000 steps"],
] as const)("shows a %s log without reps", async (measure, value, text) => {
  await show({
    exercise: { ...exercise, sets: [{ measure, setType: "normal", value }] },
  });

  expect(screen.getByText(text)).toBeTruthy();
  expect(screen.queryByText(/reps/)).toBeNull();
});

test("marks what was not filled in", async () => {
  await show({
    exercise: {
      ...exercise,
      sets: [
        { measure: "kg", setType: "normal", value: "60" },
        { measure: "time", setType: "normal" },
      ],
    },
  });

  expect(screen.getByText("? reps")).toBeTruthy();
  expect(screen.getByText("? s")).toBeTruthy();
});

test("shows notes under the rows, and nothing for blank ones", async () => {
  const view = await show();
  expect(screen.getByText("Slow on the way down")).toBeTruthy();
  await view.unmount();

  await show({ exercise: { ...exercise, notes: "  " } });
  expect(screen.queryByTestId("exercise-notes")).toBeNull();
});

test("has no actions unless asked for", async () => {
  await show();

  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByText("Copy")).toBeNull();
});

test("copies the exercise from anywhere on a copyable card", async () => {
  await show({ copyable: true });

  expect(screen.getByRole("button")).toBeTruthy();
  await fireEvent.press(screen.getByText("40 kg"));

  expect(router.push).toHaveBeenCalledWith({
    pathname: "/(screens)/logExercise",
    params: {
      copyActivity: "barbell row",
      copySets: JSON.stringify(exercise.sets),
    },
  });
});

test("hands the copy to the page when that asks for it", async () => {
  const onCopy = jest.fn();
  await show({ copyable: true, onCopy });

  await fireEvent.press(screen.getByText("40 kg"));

  expect(onCopy).toHaveBeenCalledTimes(1);
  expect(router.push).not.toHaveBeenCalled();
});

test("reads a copy-only card's content, with the copy text as the hint", async () => {
  await show({ copyable: true });

  const card = screen.getByRole("button", {
    name: /Barbell Row.*Warmup.*40 kg.*12–15 reps.*Slow on the way down/,
  });

  expect(card.props.accessibilityHint).toBe(COPY_LABEL);
  expect(card.props.accessibilityLabel).toBeUndefined();
  // The drawn "Copy" and its icon repeat the hint, so they are not read.
  expect(screen.queryByText("Copy")).toBeNull();
  expect(
    screen.getByText("Copy", { includeHiddenElements: true }),
  ).toBeTruthy();
});

test("draws its hairlines with more alpha in dark mode", async () => {
  mockScheme = "dark";
  await show();

  const line = `${Colors.dark.text}1F`;
  expect(screen.getByTestId("exercise-card")).toHaveStyle({
    borderColor: line,
  });
  expect(screen.getAllByTestId("set-row")[0]).toHaveStyle({
    borderTopColor: line,
  });
});

test("keeps edit and delete pressable on a card that is also copyable", async () => {
  await show({ copyable: true, editable: true, deletable: true });

  await fireEvent.press(screen.getByRole("button", { name: "Edit" }));
  await fireEvent.press(screen.getByRole("button", { name: "Delete" }));

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith({
    pathname: "/(screens)/editExercise",
    params: { exerciseId: "log-1" },
  });
  expect(alert).toHaveBeenCalledTimes(1);
  // Close it, so the page is not left covered.
  await act(async () => alertButtons()[0].onPress?.());

  await fireEvent.press(screen.getByRole("button", { name: COPY_LABEL }));
  expect(router.push).toHaveBeenCalledTimes(2);
});

test("deletes a saved log after the alert, and refreshes every list it was in", async () => {
  await show({ deletable: true });
  const invalidate = jest.spyOn(client, "invalidateQueries");

  await fireEvent.press(screen.getByRole("button", { name: "Delete" }));

  expect(isPageCovered()).toBe(true);
  expect(mockDeleteLog).not.toHaveBeenCalled();
  await act(async () => alertButtons()[1].onPress?.());

  expect(isPageCovered()).toBe(false);
  expect(mockDeleteLog).toHaveBeenCalledWith("log-1");
  await waitFor(() => expect(invalidate).toHaveBeenCalled());
  expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
    queryKeys.exerciseLogs.byDate("2026-10-20"),
    queryKeys.exerciseLogs.byMonth("2026-10"),
    // "Previous sessions", and "Last Session" on Home.
    queryKeys.latestExercises.all,
    ["labels", "prevExercises"],
  ]);
  expect(mockLogEvent).toHaveBeenCalledWith("exercise_deleted", {});
});

test("keeps the log when the alert is cancelled", async () => {
  await show({ deletable: true });

  await fireEvent.press(screen.getByRole("button", { name: "Delete" }));
  await act(async () => alertButtons()[0].onPress?.());

  expect(isPageCovered()).toBe(false);
  expect(mockDeleteLog).not.toHaveBeenCalled();
});

test("deletes an offline log from the device and tells the list", async () => {
  const offline = jest.fn();
  await show({ deletable: true, offline });

  await fireEvent.press(screen.getByRole("button", { name: "Delete" }));
  await act(async () => alertButtons()[1].onPress?.());

  expect(mockDeleteOffline).toHaveBeenCalledWith("log-1");
  expect(offline).toHaveBeenCalledTimes(1);
  expect(mockDeleteLog).not.toHaveBeenCalled();
});

test("cannot be pressed while it is a skeleton", async () => {
  client = createTestQueryClient();
  await render(
    <SkeletonScope loading>
      <ExerciseCard exercise={exercise} copyable />
    </SkeletonScope>,
    { wrapper: queryWrapper(client) },
  );

  await fireEvent.press(
    screen.getByText("40 kg", { includeHiddenElements: true }),
  );

  expect(router.push).not.toHaveBeenCalled();
});

test("measures the card in real pixels", async () => {
  await show();

  expect(screen.getByTestId("exercise-card").props.className).toEqual(
    expect.stringContaining(
      "mb-[12px] rounded-[24px] border px-[20px] pt-[12px] pb-[14px]",
    ),
  );
  expect(screen.getAllByTestId("set-row")[0].props.className).toEqual(
    expect.stringContaining("min-h-[41px]"),
  );
});
