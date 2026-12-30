/** Edit program: the form filled from the route, and deleting the program. */
import EditProgram from "@/app/(screens)/editProgram";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { logEvent } from "@/lib/analytics/client";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import React from "react";
import { Alert } from "react-native";

const mockUpdateProgram = jest.fn();
const mockDeleteProgram = jest.fn();
jest.mock("@/lib/firebase/program", () => ({
  updateProgram: (...args: unknown[]) => mockUpdateProgram(...args),
  deleteProgram: (id: string) => mockDeleteProgram(id),
}));
let mockProgram: string | undefined;
jest.mock("expo-router", () => ({
  useLocalSearchParams: () => ({ program: mockProgram }),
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

const program = {
  id: "ppl",
  name: "Push pull LEGS",
  days: [
    {
      isRestDay: false,
      label: { label: "💪", description: "Push", color: "red" },
      exercises: [
        {
          activity: "bench press",
          notes: "Slow",
          sets: [{ measure: "lbs", setType: "normal", reps: "8" }],
        },
        {
          activity: "plank",
          sets: [{ measure: "time", setType: "normal", value: "60" }],
        },
      ],
    },
    { isRestDay: true },
  ],
};

async function show(client = createTestQueryClient()) {
  const view = await render(<EditProgram />, { wrapper: queryWrapper(client) });
  await settle();
  return view;
}

/** An answer that waits until the test gives it. */
function held(request: jest.Mock) {
  let finish: () => void = () => undefined;
  request.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  return async () => {
    await act(async () => finish());
    await settle();
  };
}

beforeEach(() => {
  jest.mocked(router.canGoBack).mockReturnValue(true);
  mockProgram = JSON.stringify(program);
  mockUpdateProgram.mockResolvedValue({ id: "ppl" });
  mockDeleteProgram.mockResolvedValue({ id: "ppl" });
  jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("fills the form from the program", async () => {
  await show();

  expect(screen.getByRole("header", { name: "Edit program" })).toBeTruthy();
  expect(nameField().props.value).toBe("Push pull LEGS");
  expect(screen.getAllByTestId("program-form-day")).toHaveLength(2);
  expect(button("Push, change label")).toBeTruthy();
  expect(button("Rest day, change label")).toBeTruthy();
  expect(screen.getByText("bench press")).toBeTruthy();
});

test("saves the name, keeps the days as they were, and goes back", async () => {
  const client = createTestQueryClient();
  await show(client);
  const invalidate = jest.spyOn(client, "invalidateQueries");
  await fireEvent.changeText(nameField(), "PPL");

  await press("Save changes");

  expect(mockUpdateProgram).toHaveBeenCalledWith("ppl", {
    name: "PPL",
    days: program.days,
  });
  expect(logEvent).toHaveBeenCalledWith("program_edited", { day_count: 2 });
  expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
    ["programs"],
    ["programs", "ppl"],
  ]);
  expect(router.back).toHaveBeenCalledTimes(1);
});

describe("opened by a link, with nothing to go back to", () => {
  beforeEach(() => {
    jest.mocked(router.canGoBack).mockReturnValue(false);
  });

  test("goes Home after saving", async () => {
    await show();

    await press("Save changes");

    expect(router.replace).toHaveBeenCalledWith("/(tabs)");
    expect(router.back).not.toHaveBeenCalled();
  });

  test("goes Home after deleting", async () => {
    await show();

    await press("Delete program");
    await answer("Delete");

    expect(router.replace).toHaveBeenCalledWith("/(tabs)");
    expect(router.back).not.toHaveBeenCalled();
  });
});

test("asks for a name that was cleared", async () => {
  await show();
  await fireEvent.changeText(nameField(), "");

  await press("Save changes");

  expect(screen.getByText("Enter a program name to save it")).toBeTruthy();
  expect(mockUpdateProgram).not.toHaveBeenCalled();
});

test("cannot be saved once its last day is gone", async () => {
  await show();
  for (let left = 2; left > 0; left -= 1) {
    await press("Delete day 1");
    await answer("Delete");
    await settle(350);
  }

  expect(isOff("Save changes")).toBe(true);
});

test("keeps what was typed when the page is drawn again", async () => {
  const { rerender } = await show();
  await fireEvent.changeText(nameField(), "Typed");

  mockProgram = JSON.stringify({ ...program, name: "Loaded again" });
  await rerender(<EditProgram />);

  expect(nameField().props.value).toBe("Typed");
});

describe("deleting", () => {
  test("asks first, and goes back once it is deleted", async () => {
    await show();
    await press("Delete program");
    expect(mockDeleteProgram).not.toHaveBeenCalled();

    await answer("Delete");

    expect(mockDeleteProgram).toHaveBeenCalledWith("ppl");
    expect(router.back).toHaveBeenCalledTimes(1);
    // The page is sliding away: there is no program to save into any more.
    expect(isOff("Save changes")).toBe(true);
  });

  test("turns saving off meanwhile, and on again when it fails", async () => {
    const finish = held(mockDeleteProgram);
    await show();
    await press("Delete program");
    await answer("Delete");

    expect(isOff("Save changes")).toBe(true);
    expect(isOff("Delete program")).toBe(true);
    await finish();
    await screen.unmount();

    mockDeleteProgram.mockRejectedValue(new Error("offline"));
    jest.mocked(router.back).mockClear();
    await show();
    await press("Delete program");
    await answer("Delete");
    expect(isOff("Save changes")).toBe(false);
    expect(router.back).not.toHaveBeenCalled();
  });

  test("is off while the program is saved", async () => {
    const finish = held(mockUpdateProgram);
    await show();

    await tap("Save changes");

    expect(isOff("Saving...")).toBe(true);
    expect(isOff("Delete program")).toBe(true);
    await finish();
    expect(isOff("Delete program")).toBe(true);
  });
});

test.each([["missing", undefined], ["broken", "{"]])(
  "says so when the program is %s, and can be left",
  async (_name, param) => {
    mockProgram = param;
    await show();

    expect(screen.getByText("Program not found")).toBeTruthy();
    expect(screen.queryByText("Save changes")).toBeNull();
    await press("Back");
    expect(router.back).toHaveBeenCalledTimes(1);
  },
);
