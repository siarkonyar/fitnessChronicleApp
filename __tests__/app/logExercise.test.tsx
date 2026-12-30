/** Log exercise: from an empty or copied form to a saved log. */
import LogExercise from "@/app/(screens)/logExercise";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { logEvent } from "@/lib/analytics/client";
import { getTodayString } from "@/lib/dateUtils";
import { queryKeys } from "@/constants/QueryKeys";
import { pendingExercisesOf } from "@/lib/pendingExercises";
import { onlineManager, QueryObserver } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import React from "react";
import { Alert, ScrollView, type ScrollViewInstance } from "react-native";

const mockAddExerciseLog = jest.fn();
const mockGetLatest = jest.fn();
const mockHandleMutationError = jest.fn();
const mockGetDefaultMeasurement = jest.fn();
let mockParams: Record<string, string> = {};

// jest-expo has every native module, but draws nothing for the system's switch.
jest.mock("@/components/exercise/UnitToggle", () =>
  jest.requireActual("@/components/exercise/UnitPill"),
);
jest.mock("@/lib/firebase/exercise", () => ({
  addExerciseLog: (log: unknown) => mockAddExerciseLog(log),
  newExerciseLogId: () => "new-log",
  isSignedInAs: () => true,
  getLatestExercisesByName: (name: string) => mockGetLatest(name),
  getAllExerciseNames: () => Promise.resolve([]),
}));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: { uid: "test-user" } }),
}));
const mockPreventRemove = jest.fn();
jest.mock("expo-router", () => ({
  usePreventRemove: (...args: unknown[]) => mockPreventRemove(...args),
  useLocalSearchParams: () => mockParams,
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));
jest.mock("@/lib/offlineStorage", () => ({
  getDefaultRepType: () => Promise.resolve(false),
  getDefaultMeasurement: () => mockGetDefaultMeasurement(),
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleQueryError: jest.fn(),
    handleMutationError: mockHandleMutationError,
  }),
}));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));
jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("@gorhom/bottom-sheet", () =>
  jest.requireActual("@gorhom/bottom-sheet/mock"),
);
jest.mock("@/components/ThemedBottomSheetModal", () => () => null);
jest.mock("expo-linear-gradient", () => ({ LinearGradient: () => null }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }),
}));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const benchSets = [
  { measure: "lbs", setType: "warmup", value: "40", reps: "12-15" },
  { measure: "lbs", setType: "normal", value: "60", reps: "9-10" },
];
const copied = {
  copyActivity: "bench press",
  copySets: JSON.stringify(benchSets),
};
const session = {
  id: "log-1",
  date: "2025-12-21",
  activity: "bench press",
  sets: [{ measure: "lbs", setType: "normal", value: "57.5", reps: "7-8" }],
};

const client = () => createTestQueryClient();

/** Queries tell their components a moment after they get an answer. */
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

async function show(queryClient = client()) {
  await render(<LogExercise />, { wrapper: queryWrapper(queryClient) });
  await settle();
}

const button = (name: string) => screen.getByRole("button", { name });
const isOff = (name: string) =>
  Boolean(button(name).props.accessibilityState?.disabled);
const nameField = () => screen.getByLabelText("Exercise name");
const selectedUnit = () =>
  ["Kg", "Lbs"].find(
    (unit) => button(unit).props.accessibilityState.selected === true,
  );
/** The test stand-in for ScrollView shares this one between all of them. */
async function getScrollTo() {
  const ref = React.createRef<ScrollViewInstance>();
  const view = await render(<ScrollView ref={ref} />);
  const scrollTo = ref.current?.scrollTo;
  await view.unmount();
  return scrollTo;
}
const alert = jest.spyOn(Alert, "alert");

beforeEach(() => {
  mockParams = {};
  mockGetDefaultMeasurement.mockResolvedValue("kg");
  mockGetLatest.mockResolvedValue([]);
  mockAddExerciseLog.mockResolvedValue("new-log");
  alert.mockImplementation(() => undefined);
});

afterEach(() => {
  jest.clearAllMocks();
});

test("starts empty in the default unit, with the button off", async () => {
  mockGetDefaultMeasurement.mockResolvedValue("lbs");
  await show();

  expect(nameField().props.value).toBe("");
  expect(selectedUnit()).toBe("Lbs");
  expect(isOff("Log exercise")).toBe(true);
  expect(screen.queryByText("Previous sessions")).toBeNull();
});

test("turns the button on with the first set", async () => {
  await show();

  await fireEvent.press(button("Add set"));

  expect(isOff("Log exercise")).toBe(false);
});

test("opens with the exercise that was copied", async () => {
  mockParams = copied;
  await show();

  expect(nameField().props.value).toBe("Bench Press");
  expect(selectedUnit()).toBe("Lbs");
  expect(screen.getByText("60")).toBeTruthy();
  expect(mockGetDefaultMeasurement).not.toHaveBeenCalled();
});

test("saves the log, reports it, refreshes the lists and goes Home", async () => {
  mockParams = copied;
  const queryClient = client();
  const invalidate = jest.spyOn(queryClient, "invalidateQueries");
  await show(queryClient);

  await fireEvent.press(button("Log exercise"));
  await settle();

  expect(mockAddExerciseLog).toHaveBeenCalledWith({
    date: getTodayString(),
    activity: "bench press",
    sets: benchSets,
  });
  expect(logEvent).toHaveBeenCalledWith("exercise_logged", {
    measure: "lbs",
    set_count: 2,
    source: "online",
  });
  expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
    ["exerciseLogs", getTodayString()],
    ["exerciseLogs", getTodayString().slice(0, 7)],
    ["latestExercises"],
    ["labels", "prevExercises"],
    ["streakWeeks"],
  ]);
  expect(router.push).toHaveBeenCalledWith("/(tabs)");
  // The page stays below the new one, ready for the next exercise.
  expect(nameField().props.value).toBe("");
  expect(isOff("Log exercise")).toBe(true);
});

test("reloads a streak that still counted as fresh", async () => {
  mockParams = copied;
  const queryClient = client();
  const getStreak = jest.fn().mockResolvedValueOnce(0).mockResolvedValue(1);
  const streak = new QueryObserver(queryClient, {
    queryKey: queryKeys.streak.all,
    queryFn: getStreak,
    staleTime: Infinity,
  });
  const stop = streak.subscribe(() => undefined);
  await show(queryClient);
  expect(streak.getCurrentResult().data).toBe(0);

  await fireEvent.press(button("Log exercise"));
  await settle();

  expect(streak.getCurrentResult().data).toBe(1);
  stop();
});

test("switches the unit without touching the figures", async () => {
  mockParams = copied;
  await show();

  await fireEvent.press(button("Kg"));
  await fireEvent.press(button("Log exercise"));

  expect(mockAddExerciseLog.mock.calls[0][0].sets).toEqual(
    benchSets.map((set) => ({ ...set, measure: "kg" })),
  );
});

test("has no unit to switch for time, distance and steps", async () => {
  mockParams = {
    copyActivity: "plank",
    copySets: JSON.stringify([{ measure: "time", setType: "normal", value: "90" }]),
  };
  await show();

  expect(screen.queryByLabelText("Unit")).toBeNull();
  await fireEvent.press(button("Log exercise"));
  expect(mockAddExerciseLog.mock.calls[0][0].sets).toEqual([
    { measure: "time", setType: "normal", value: "90" },
  ]);
});

test("asks for a missing name until one is typed", async () => {
  mockParams = { ...copied, copyActivity: "" };
  const scrollTo = await getScrollTo();
  await show();
  expect(screen.queryByText("Enter an exercise name to log it")).toBeNull();

  await fireEvent.press(button("Log exercise"));
  expect(screen.getByText("Enter an exercise name to log it")).toBeTruthy();
  expect(scrollTo).toHaveBeenCalledWith({ y: 0 });
  expect(mockAddExerciseLog).not.toHaveBeenCalled();

  await fireEvent.changeText(nameField(), "b");
  expect(screen.queryByText("Enter an exercise name to log it")).toBeNull();
});

test.each([
  ["ab", "Use at least 3 letters"],
  ["a".repeat(101), "Use at most 100 letters"],
])("does not log an exercise named %s", async (name, error) => {
  mockParams = { ...copied, copyActivity: name };
  await show();

  await fireEvent.press(button("Log exercise"));

  expect(screen.getByText(error)).toBeTruthy();
  expect(mockAddExerciseLog).not.toHaveBeenCalled();
});

test.each(["abs", "a".repeat(100)])(
  "logs an exercise named %s",
  async (name) => {
    mockParams = { ...copied, copyActivity: name };
    await show();

    await fireEvent.press(button("Log exercise"));

    expect(mockAddExerciseLog.mock.calls[0][0].activity).toBe(name);
  },
);

test("keeps the form after a failed save, to try again", async () => {
  const logError = jest
    .spyOn(console, "error")
    .mockImplementation(() => undefined);
  mockAddExerciseLog.mockRejectedValue(new Error("unavailable"));
  mockParams = copied;
  await show();

  await fireEvent.press(button("Log exercise"));
  await settle();

  expect(mockHandleMutationError).toHaveBeenCalledTimes(1);
  expect(logError).toHaveBeenCalledTimes(1);
  logError.mockRestore();
  expect(router.push).not.toHaveBeenCalled();
  expect(nameField().props.value).toBe("Bench Press");
  expect(isOff("Log exercise")).toBe(false);

  mockAddExerciseLog.mockResolvedValue("new-log");
  await fireEvent.press(button("Log exercise"));
  await settle();
  expect(router.push).toHaveBeenCalledWith("/(tabs)");
});

test("logs once for two quick taps", async () => {
  mockParams = copied;
  await show();
  const { onClick } = button("Log exercise").props;

  await act(async () => {
    onClick();
    onClick();
  });

  expect(mockAddExerciseLog).toHaveBeenCalledTimes(1);
});

test("opens without sets when the copied ones are broken", async () => {
  mockParams = { copyActivity: "bench press", copySets: "[null]" };
  await show();

  expect(nameField().props.value).toBe("Bench Press");
  expect(isOff("Log exercise")).toBe(true);
});

describe("copying a previous session", () => {
  beforeEach(() => {
    mockGetLatest.mockResolvedValue([session]);
  });

  const alertButton = (text: string) =>
    alert.mock.calls[0][2]?.find((option) => option.text === text);

  test("fills an empty form with its sets and unit", async () => {
    mockParams = { copyActivity: "bench press" };
    await show();
    expect(selectedUnit()).toBe("Kg");

    await fireEvent.press(await screen.findByText("57.5 lbs"));

    expect(alert).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByText("57.5")).toBeTruthy();
    expect(selectedUnit()).toBe("Lbs");
    expect(isOff("Log exercise")).toBe(false);
  });

  test("asks before it replaces sets", async () => {
    mockParams = copied;
    await show();

    await fireEvent.press(await screen.findByText("57.5 lbs"));
    expect(screen.getByText("60")).toBeTruthy();
    expect(screen.queryByText("57.5")).toBeNull();

    await act(async () => alertButton("Replace")?.onPress?.());
    expect(screen.queryByText("60")).toBeNull();
    expect(screen.getByText("57.5")).toBeTruthy();
  });

  test("keeps the sets when the answer is no", async () => {
    mockParams = copied;
    await show();
    await fireEvent.press(await screen.findByText("57.5 lbs"));

    await act(async () => alertButton("Cancel")?.onPress?.());

    expect(screen.getByText("60")).toBeTruthy();
  });
});

test("keeps an exercise logged offline and goes Home", async () => {
  mockParams = copied;
  await show();
  onlineManager.setOnline(false);

  await fireEvent.press(button("Log exercise"));
  await settle();
  onlineManager.setOnline(true);

  expect(mockAddExerciseLog).not.toHaveBeenCalled();
  expect(router.push).toHaveBeenCalledWith("/(tabs)");
  expect(pendingExercisesOf("test-user")).toMatchObject([
    { log: { activity: "bench press", date: getTodayString() } },
  ]);
  expect(logEvent).toHaveBeenCalledWith(
    "exercise_logged",
    expect.objectContaining({ source: "offline" }),
  );
});

test("asks before it is left with sets that are not saved", async () => {
  mockParams = copied;
  await show();
  const asks = () => mockPreventRemove.mock.lastCall[0];
  // Nothing was entered: the copy can be made again.
  expect(asks()).toBe(false);

  await fireEvent.press(button("Kg"));
  expect(asks()).toBe(true);

  const repeat = jest.fn();
  mockPreventRemove.mock.lastCall[1]({ repeat });
  const [title, , buttons] = alert.mock.lastCall!;
  expect(title).toBe("Discard your changes?");
  expect(repeat).not.toHaveBeenCalled();
  await act(async () =>
    buttons?.find(({ text }) => text === "Discard")?.onPress?.(),
  );
  expect(asks()).toBe(false);
  expect(repeat).toHaveBeenCalledTimes(1);
});

test("does not ask after the exercise is saved", async () => {
  mockParams = copied;
  await show();
  await fireEvent.press(button("Kg"));
  await fireEvent.press(button("Log exercise"));
  await settle();

  expect(mockPreventRemove.mock.lastCall[0]).toBe(false);
});
