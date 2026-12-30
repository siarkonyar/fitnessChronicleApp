/** Create program: a name and days, saved as the program stores them. */
import CreateProgram from "@/app/(screens)/createProgram";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { logEvent } from "@/lib/analytics/client";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import React from "react";
import { Alert, ScrollView, type ScrollViewInstance } from "react-native";

const mockAddProgram = jest.fn();
jest.mock("@/lib/firebase/program", () => ({
  addProgram: (...args: unknown[]) => mockAddProgram(...args),
}));
jest.mock("expo-router", () => ({
  router: {
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
}));
jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: () =>
    Promise.resolve([
      { id: "push", label: "💪", description: "Push", dates: ["2026-12-01"] },
    ]),
}));
jest.mock("@/lib/firebase/exercise", () => ({
  getAllExerciseNames: () => Promise.resolve([]),
}));
jest.mock("@/lib/offlineStorage", () => ({
  getDefaultRepType: () => Promise.resolve(true),
  getDefaultMeasurement: () => Promise.resolve("kg"),
}));
const mockHandleMutationError = jest.fn();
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
jest.mock("@/components/ThemedBottomSheetModal", () =>
  jest.requireActual("@/components/ui/__tests__/sheetMock"),
);
jest.mock("@gorhom/bottom-sheet", () => {
  const { TextInput, View } = jest.requireActual("react-native");
  return {
    BottomSheetTextInput: TextInput,
    BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
    BottomSheetScrollView: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});
jest.mock("@/context/SheetBlurTargetContext", () => ({
  SheetModalProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("react-native-gesture-handler", () => ({
  GestureHandlerRootView: ({ children }: { children: React.ReactNode }) =>
    children,
}));
jest.mock("expo-linear-gradient", () => ({ LinearGradient: () => null }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }),
}));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const settle = (ms = 20) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
const button = (name: string) => screen.getByRole("button", { name });
const press = async (name: string) => {
  await fireEvent.press(button(name));
  await settle();
};
/** A press waits for what it started, so one that hangs is only tapped. */
const tap = async (name: string) => {
  const { onClick } = button(name).props;
  await act(async () => {
    onClick();
  });
  await settle();
};
const isOff = (name: string) =>
  Boolean(button(name).props.accessibilityState?.disabled);
const nameField = () => screen.getByLabelText("Program name");
/** Answers the question that was asked last. */
const answer = async (text: string) => {
  const choice = jest
    .mocked(Alert.alert)
    .mock.lastCall?.[2]?.find((option) => option.text === text);
  await act(async () => choice?.onPress?.());
  await settle();
};

/** The test stand-in for ScrollView shares its methods between all of them. */
async function getScroll() {
  const ref = React.createRef<ScrollViewInstance>();
  const view = await render(<ScrollView ref={ref} />);
  const { scrollTo, scrollToEnd } = ref.current!;
  await view.unmount();
  return { scrollTo, scrollToEnd };
}

async function show(client = createTestQueryClient()) {
  const view = await render(<CreateProgram />, {
    wrapper: queryWrapper(client),
  });
  await settle();
  return view;
}

async function addExercise(name: string) {
  await press("Add exercise");
  await fireEvent.changeText(screen.getByLabelText("Exercise name"), name);
  await press("Add set");
  // The day's button of the same name is behind the sheet.
  await fireEvent.press(
    screen.getAllByRole("button", { name: "Add exercise" }).at(-1)!,
  );
  await settle();
}

beforeEach(() => {
  jest.mocked(router.canGoBack).mockReturnValue(true);
  mockAddProgram.mockResolvedValue({ id: "new" });
  jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("starts empty, and cannot be saved without a day", async () => {
  await show();

  expect(screen.getByRole("header", { name: "Create program" })).toBeTruthy();
  expect(nameField().props.value).toBe("");
  expect(screen.queryByTestId("program-form-day")).toBeNull();
  expect(screen.queryByText("Add rest day")).toBeNull();
  expect(isOff("Create program")).toBe(true);

  await press("Add day");
  expect(isOff("Create program")).toBe(false);
});

test("saves the program, reports it, refreshes the lists and goes back", async () => {
  const client = createTestQueryClient();
  await show(client);
  const invalidate = jest.spyOn(client, "invalidateQueries");
  await fireEvent.changeText(nameField(), "  Push Pull  ");
  await press("Add day");
  await press("Assign label");
  await press("Push");
  await addExercise("Bench Press");
  await press("Add day");
  await press("Assign label");
  await press("Rest day");

  await press("Create program");

  expect(mockAddProgram).toHaveBeenCalledWith("Push Pull", [
    {
      isRestDay: false,
      label: { label: "💪", description: "Push" },
      exercises: [
        {
          activity: "bench press",
          sets: [{ measure: "kg", setType: "normal", reps: "1" }],
        },
      ],
    },
    { isRestDay: true },
  ]);
  expect(logEvent).toHaveBeenCalledWith("program_created", {
    day_count: 2,
    source: "manual",
  });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["programs"] });
  expect(router.back).toHaveBeenCalledTimes(1);
});

test("scrolls to a new day once it has slid in", async () => {
  const { scrollToEnd } = await getScroll();
  await show();

  await press("Add day");
  expect(scrollToEnd).not.toHaveBeenCalled();
  await settle(350);

  expect(scrollToEnd).toHaveBeenCalledWith({ animated: true });
});

test("waits for a new day that is still sliding in", async () => {
  const { scrollToEnd } = await getScroll();
  await show();
  jest.useFakeTimers();
  const wait = (ms: number) =>
    act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });
  await fireEvent.press(screen.getByRole("button", { name: "Add day" }));
  await wait(290);

  await fireEvent(
    screen.getByTestId("form-page-scroll"),
    "contentSizeChange",
    390,
    900,
  );
  await wait(50);
  expect(scrollToEnd).not.toHaveBeenCalled();

  await wait(50);
  expect(scrollToEnd).toHaveBeenCalledTimes(1);
});

test("stays where it is when the page changes without a new day", async () => {
  const { scrollToEnd } = await getScroll();
  await show();

  await fireEvent(
    screen.getByTestId("form-page-scroll"),
    "contentSizeChange",
    390,
    900,
  );
  await settle(350);

  expect(scrollToEnd).not.toHaveBeenCalled();
});

test("asks for a name until something is typed", async () => {
  const { scrollTo } = await getScroll();
  await show();
  await press("Add day");
  await fireEvent.changeText(nameField(), "  ");

  await press("Create program");
  const error = "Enter a program name to create it";
  expect(screen.getByText(error)).toBeTruthy();
  expect(scrollTo).toHaveBeenCalledWith({ y: 0 });
  expect(mockAddProgram).not.toHaveBeenCalled();

  await fireEvent.changeText(nameField(), "P");
  expect(screen.queryByText(error)).toBeNull();
});

test("saves once for two quick taps, and says that it is busy", async () => {
  let finish: (value: { id: string }) => void = () => undefined;
  mockAddProgram.mockReturnValue(
    new Promise((resolve) => (finish = resolve)),
  );
  await show();
  await fireEvent.changeText(nameField(), "Push Pull");
  await press("Add day");
  const { onClick } = button("Create program").props;

  await act(async () => {
    onClick();
    onClick();
  });
  await settle();
  expect(isOff("Creating...")).toBe(true);

  await act(async () => finish({ id: "new" }));
  await settle();
  expect(mockAddProgram).toHaveBeenCalledTimes(1);
  // The page is sliding away by now, and must not save again.
  expect(isOff("Creating...")).toBe(true);
});

test("goes Home after saving when the page was opened by a link", async () => {
  jest.mocked(router.canGoBack).mockReturnValueOnce(false);
  await show();
  await fireEvent.changeText(nameField(), "Push Pull");
  await press("Add day");

  await press("Create program");

  expect(router.replace).toHaveBeenCalledWith("/(tabs)");
  expect(router.back).not.toHaveBeenCalled();
});

test("stays, and can be saved again, when saving fails", async () => {
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  mockAddProgram.mockRejectedValueOnce(new Error("offline"));
  await show();
  await fireEvent.changeText(nameField(), "Push Pull");
  await press("Add day");

  await press("Create program");
  expect(mockHandleMutationError).toHaveBeenCalledTimes(1);
  expect(router.back).not.toHaveBeenCalled();
  expect(nameField().props.value).toBe("Push Pull");

  await press("Create program");
  expect(mockAddProgram).toHaveBeenCalledTimes(2);
  expect(router.back).toHaveBeenCalledTimes(1);
});

test("does not go back twice when it is saved after the user left", async () => {
  let finish: (value: { id: string }) => void = () => undefined;
  mockAddProgram.mockReturnValue(
    new Promise((resolve) => (finish = resolve)),
  );
  const { unmount } = await show();
  await fireEvent.changeText(nameField(), "Push Pull");
  await press("Add day");
  await tap("Create program");

  await unmount();
  await act(async () => finish({ id: "new" }));
  await settle();

  expect(logEvent).toHaveBeenCalledWith("program_created", expect.anything());
  expect(router.back).not.toHaveBeenCalled();
});

test("deletes the right day, after asking", async () => {
  await show();
  await press("Add day");
  await press("Assign label");
  await press("Push");
  await press("Add day");

  await press("Delete day 1");
  expect(Alert.alert).toHaveBeenCalledWith(
    "Delete Day",
    "Are you sure you want to delete this day?",
    expect.anything(),
  );
  await answer("Cancel");
  expect(screen.getAllByTestId("program-form-day")).toHaveLength(2);

  await press("Delete day 1");
  await answer("Delete");
  await settle(350);

  expect(screen.getAllByTestId("program-form-day")).toHaveLength(1);
  expect(button("Assign label")).toBeTruthy();
  expect(screen.queryByText("Push")).toBeNull();
  expect(button("Delete day 1")).toBeTruthy();
});

test("brings back what a rest day had when it is a workout day again", async () => {
  await show();
  await press("Add day");
  await press("Assign label");
  await press("Push");
  await addExercise("Bench Press");

  await press("Push, change label");
  await press("Rest day");
  await settle(350);
  expect(screen.queryByText("bench press")).toBeNull();

  await press("Rest day, change label");
  await press("Rest day");

  expect(button("Push, change label")).toBeTruthy();
  expect(screen.getByText("bench press")).toBeTruthy();
});

test("removes an exercise without asking", async () => {
  await show();
  await press("Add day");
  await addExercise("Bench Press");

  await press("Delete Bench Press");
  await settle(350);

  expect(screen.queryByText("bench press")).toBeNull();
  expect(Alert.alert).not.toHaveBeenCalled();
});
