/** Edit exercise: the form follows each loaded version of the exercise. */
import EditExercise from "@/app/(screens)/editExercise";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { logEvent } from "@/lib/analytics/client";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import React from "react";

const mockGetExerciseLogById = jest.fn();
const mockEditExerciseLog = jest.fn();
const mockGetLatest = jest.fn();
const mockHandleMutationError = jest.fn();

// jest-expo has every native module, but draws nothing for the system's switch.
jest.mock("@/components/exercise/UnitToggle", () =>
  jest.requireActual("@/components/exercise/UnitPill"),
);
jest.mock("@/lib/firebase/exercise", () => ({
  getExerciseLogById: (id: string) => mockGetExerciseLogById(id),
  editExerciseLog: (id: string, log: unknown) => mockEditExerciseLog(id, log),
  getLatestExercisesByName: () => mockGetLatest(),
  getAllExerciseNames: () => Promise.resolve([]),
}));
const mockPreventRemove = jest.fn();
jest.mock("expo-router", () => ({
  usePreventRemove: (...args: unknown[]) => mockPreventRemove(...args),
  useLocalSearchParams: () => ({ exerciseId: "log-1" }),
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));
jest.mock("@/lib/offlineStorage", () => ({
  getDefaultRepType: () => Promise.resolve(false),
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

const loggedBench = {
  id: "log-1",
  date: "2026-10-20",
  activity: "bench press",
  sets: [
    { measure: "kg", setType: "normal", value: "80", reps: "5-6" },
    { measure: "kg", setType: "normal", value: "85", reps: "3-4" },
  ],
};

/** Queries tell their components a moment after they get an answer. */
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

async function show(client = createTestQueryClient()) {
  await render(<EditExercise />, { wrapper: queryWrapper(client) });
  await settle();
}

const button = (name: string) => screen.getByRole("button", { name });
const isOff = () =>
  Boolean(button("Save changes").props.accessibilityState?.disabled);
const nameField = () => screen.getByLabelText("Exercise name");

beforeEach(() => {
  // A new Date each time, as from the backend, so no two loads are the same.
  mockGetExerciseLogById.mockImplementation(() =>
    Promise.resolve({ ...loggedBench, createdAt: new Date(0) }),
  );
  mockEditExerciseLog.mockResolvedValue({ id: "log-1" });
  mockGetLatest.mockResolvedValue([]);
});

afterEach(() => {
  jest.clearAllMocks();
});

test("fills the form from the loaded exercise", async () => {
  await show();

  expect(nameField().props.value).toBe("Bench Press");
  for (const figure of ["80", "5–6", "85", "3–4"]) {
    expect(screen.getByText(figure)).toBeTruthy();
  }
});

test("keeps the saved reps when they replace the loading skeleton", async () => {
  const savedSets = Array.from({ length: 5 }, (_, index) => ({
    measure: "kg",
    setType: "normal",
    value: String(60 + index),
    reps: "5-6",
  }));
  let finishLoading = (_log: unknown) => {};
  mockGetExerciseLogById.mockReturnValue(
    new Promise((resolve) => {
      finishLoading = resolve;
    }),
  );
  await show();
  const hidden = { includeHiddenElements: true };
  // The skeleton's own sets are there, without a wheel that could report them.
  expect(screen.getAllByTestId("set-card", hidden)).toHaveLength(3);
  expect(screen.queryByTestId("wheel-scroll", hidden)).toBeNull();

  await act(async () => finishLoading({ ...loggedBench, sets: savedSets }));
  await settle();
  expect(screen.getAllByText("5–6")).toHaveLength(5);
  expect(screen.queryByText("9–10")).toBeNull();
  expect(isOff()).toBe(true);

  // Every wheel comes to rest without the user, which must change nothing.
  for (let index = 0; index < savedSets.length; index += 1) {
    await fireEvent.press(
      screen.getAllByTestId("set-row-closed")[index === 0 ? 0 : index - 1],
    );
    await fireEvent(screen.getByTestId("wheel-scroll"), "momentumScrollEnd", {
      nativeEvent: { contentOffset: { x: 0 } },
    });
  }
  expect(isOff()).toBe(true);

  await fireEvent.changeText(nameField(), "Barbell Row");
  await fireEvent.press(button("Save changes"));
  expect(mockEditExerciseLog.mock.calls[0][1].sets).toEqual(savedSets);
});

test("refills the form when the exercise reloads with new data", async () => {
  const client = createTestQueryClient();
  await show(client);

  mockGetExerciseLogById.mockResolvedValue({
    ...loggedBench,
    sets: [{ measure: "kg", setType: "normal", value: "90", reps: "2" }],
  });
  await act(() => client.invalidateQueries());
  await settle();

  expect(await screen.findByText("90")).toBeTruthy();
  expect(screen.queryByText("80")).toBeNull();
  expect(isOff()).toBe(true);
});

test("keeps what was typed when the exercise reloads", async () => {
  const client = createTestQueryClient();
  await show(client);
  await fireEvent.press(screen.getAllByTestId("set-row-closed")[0]);
  await fireEvent.changeText(screen.getByLabelText("Weight"), "82.5");

  await act(() => client.invalidateQueries());
  await settle();
  await act(() => client.invalidateQueries());
  await settle();

  expect(mockGetExerciseLogById).toHaveBeenCalledTimes(3);
  expect(screen.getByLabelText("Weight").props.value).toBe("82.5");
  expect(isOff()).toBe(false);
});

test("keeps the open set open when the same exercise reloads", async () => {
  const client = createTestQueryClient();
  await show(client);
  await fireEvent.press(screen.getAllByTestId("set-row-closed")[0]);

  await act(() => client.invalidateQueries());
  await settle();

  expect(screen.getByLabelText("Weight").props.value).toBe("80");
});

describe("Save changes", () => {
  test("is off until the name differs, and again once it does not", async () => {
    await show();
    expect(isOff()).toBe(true);

    await fireEvent.changeText(nameField(), "Incline Bench Press");
    expect(isOff()).toBe(false);

    await fireEvent.changeText(nameField(), "Bench Press");
    expect(isOff()).toBe(true);
  });

  test("follows the unit", async () => {
    await show();

    await fireEvent.press(button("Lbs"));
    expect(isOff()).toBe(false);

    await fireEvent.press(button("Kg"));
    expect(isOff()).toBe(true);
  });

  test("follows the sets", async () => {
    await show();
    await fireEvent.press(screen.getAllByTestId("set-row-closed")[0]);
    expect(isOff()).toBe(true);

    await fireEvent.changeText(screen.getByLabelText("Weight"), "82.5");
    expect(isOff()).toBe(false);

    await fireEvent.changeText(screen.getByLabelText("Weight"), "80");
    expect(isOff()).toBe(true);
  });

  test("is off without sets", async () => {
    await show();
    for (let left = 2; left > 0; left -= 1) {
      await fireEvent.press(screen.getAllByTestId("set-row-closed")[0]);
      await fireEvent.press(button("Remove set"));
    }

    expect(isOff()).toBe(true);
  });
});

// The exercise is from an earlier day, and stays there.
test("saves the changes, reports them, refreshes the lists of its day and goes Home", async () => {
  const client = createTestQueryClient();
  await show(client);
  const invalidate = jest.spyOn(client, "invalidateQueries");

  await fireEvent.press(button("Lbs"));
  await fireEvent.press(button("Save changes"));
  await settle();

  expect(mockEditExerciseLog).toHaveBeenCalledWith("log-1", {
    date: loggedBench.date,
    activity: "bench press",
    sets: loggedBench.sets.map((set) => ({ ...set, measure: "lbs" })),
  });
  expect(logEvent).toHaveBeenCalledWith("exercise_edited", {
    measure: "lbs",
    set_count: 2,
  });
  expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
    ["exerciseLogs", loggedBench.date],
    ["exerciseLogs", loggedBench.date.slice(0, 7)],
    ["latestExercises"],
    ["labels", "prevExercises"],
    ["exerciseLogs", "log-1"],
  ]);
  expect(router.push).toHaveBeenCalledWith("/(tabs)");
});

test("shows the saved figures when the log is opened again", async () => {
  const client = createTestQueryClient();
  // Fresh for a while, as in the app: only the save itself makes it reload.
  const defaults = client.getDefaultOptions();
  client.setDefaultOptions({
    ...defaults,
    queries: { ...defaults.queries, staleTime: Infinity },
  });
  await show(client);
  mockEditExerciseLog.mockImplementation((id, log) => {
    mockGetExerciseLogById.mockResolvedValue({ id, ...log });
    return Promise.resolve({ id });
  });

  await fireEvent.press(screen.getAllByTestId("set-row-closed")[0]);
  await fireEvent.changeText(screen.getByLabelText("Weight"), "82.5");
  await fireEvent.press(button("Save changes"));
  await settle();
  // The page that was left stays empty while its exercise reloads.
  expect(nameField().props.value).toBe("");
  await screen.unmount();

  await show(client);
  expect(screen.getByText("82.5")).toBeTruthy();
  expect(isOff()).toBe(true);
});

test("saves once for two quick taps", async () => {
  await show();
  await fireEvent.press(button("Lbs"));
  const { onClick } = button("Save changes").props;

  await act(async () => {
    onClick();
    onClick();
  });

  expect(mockEditExerciseLog).toHaveBeenCalledTimes(1);
});

test("asks for a name that was cleared", async () => {
  await show();

  await fireEvent.changeText(nameField(), "");
  await fireEvent.press(button("Save changes"));

  expect(screen.getByText("Enter an exercise name to save it")).toBeTruthy();
  expect(mockEditExerciseLog).not.toHaveBeenCalled();
});

test("lists the previous sessions without offering to copy them", async () => {
  mockGetLatest.mockResolvedValue([loggedBench]);
  await show();

  expect(await screen.findByText("Previous sessions")).toBeTruthy();
  expect(await screen.findByText("80 kg")).toBeTruthy();
  expect(screen.queryByText("Copy", { includeHiddenElements: true })).toBeNull();
});

test("asks before it is left with changes, until they are saved", async () => {
  await show();
  const asks = () => mockPreventRemove.mock.lastCall[0];
  expect(asks()).toBe(false);

  await fireEvent.press(button("Lbs"));
  expect(asks()).toBe(true);

  await fireEvent.press(button("Save changes"));
  await settle();
  expect(asks()).toBe(false);
});
