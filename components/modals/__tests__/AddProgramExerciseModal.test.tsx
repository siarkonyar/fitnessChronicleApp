/** The exercise sheet of a program day: a name and sets with only reps. */
import AddProgramExerciseModal, {
  type AddProgramExerciseModalProps,
} from "@/components/modals/AddProgramExerciseModal";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import React from "react";

let mockMeasure: "kg" | "lbs" = "kg";
jest.mock("@/lib/offlineStorage", () => ({
  getDefaultRepType: () => Promise.resolve(true),
  getDefaultMeasurement: () => Promise.resolve(mockMeasure),
}));
jest.mock("@/lib/firebase/exercise", () => ({
  getAllExerciseNames: () => Promise.resolve([]),
}));
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));
jest.mock("@/context/SheetBlurTargetContext", () => ({
  SheetModalProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("react-native-gesture-handler", () => ({
  GestureHandlerRootView: ({ children }: { children: React.ReactNode }) =>
    children,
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

const bench = {
  activity: "bench press",
  sets: [
    { measure: "lbs" as const, setType: "warmup" as const, reps: "10" },
    { measure: "lbs" as const, setType: "normal" as const, reps: "8" },
  ],
};
const squat = {
  activity: "squat",
  sets: [{ measure: "kg" as const, setType: "normal" as const, reps: "5" }],
};

const onClose = jest.fn();
const onSave = jest.fn();
const modal = (props: Partial<AddProgramExerciseModalProps> = {}) => (
  <AddProgramExerciseModal
    visible
    dayNumber={3}
    onClose={onClose}
    onSave={onSave}
    {...props}
  />
);
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
async function show(props?: Partial<AddProgramExerciseModalProps>) {
  const view = await render(modal(props), {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  await settle();
  return view;
}

const button = (name: string) => screen.getByRole("button", { name });
const isOff = (name: string) =>
  Boolean(button(name).props.accessibilityState?.disabled);
const nameField = () => screen.getByLabelText("Exercise name");
/** The native modal, which reports Android's back button. */
const modalHost = () => {
  let host = nameField();
  while (host.type !== "Modal" && host.parent) host = host.parent;
  return host;
};
const closedSets = () => screen.queryAllByTestId("set-row-closed");

beforeEach(() => {
  mockMeasure = "kg";
  jest.clearAllMocks();
});

test("opens empty for a new exercise", async () => {
  await show();

  expect(screen.getByRole("header", { name: "Add exercise" })).toBeTruthy();
  expect(screen.getByLabelText("Day 3")).toBeTruthy();
  expect(nameField().props.value).toBe("");
  expect(isOff("Add exercise")).toBe(true);
});

test("adds an exercise with reps, and the user's unit but no weight", async () => {
  mockMeasure = "lbs";
  await show();
  await fireEvent.changeText(nameField(), " Lat Pulldown ");
  await fireEvent.press(button("Add set"));

  expect(screen.queryByLabelText("Weight")).toBeNull();
  expect(screen.queryByText(/kg|lbs/i)).toBeNull();
  await fireEvent.changeText(screen.getByLabelText("Reps"), "12");
  await fireEvent.press(button("Add exercise"));

  expect(onSave).toHaveBeenCalledWith({
    activity: "lat pulldown",
    sets: [{ measure: "lbs", setType: "normal", reps: "12" }],
  });
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("adds it once for two quick taps", async () => {
  await show();
  await fireEvent.changeText(nameField(), "Squat");
  await fireEvent.press(button("Add set"));
  const { onClick } = button("Add exercise").props;

  await act(async () => {
    onClick();
    onClick();
  });

  expect(onSave).toHaveBeenCalledTimes(1);
});

test("asks for a name until something is typed", async () => {
  await show();
  await fireEvent.press(button("Add set"));

  await fireEvent.press(button("Add exercise"));
  const error = "Enter an exercise name to add it";
  expect(screen.getByText(error)).toBeTruthy();
  expect(onSave).not.toHaveBeenCalled();

  await fireEvent.changeText(nameField(), "a");
  expect(screen.queryByText(error)).toBeNull();
});

test.each([
  ["ab", "Use at least 3 letters"],
  ["a".repeat(101), "Use at most 100 letters"],
])("does not add an exercise named %s", async (name, error) => {
  await show();
  await fireEvent.changeText(nameField(), name);
  await fireEvent.press(button("Add set"));

  await fireEvent.press(button("Add exercise"));

  expect(screen.getByText(error)).toBeTruthy();
  expect(onSave).not.toHaveBeenCalled();
});

test.each(["abs", "a".repeat(100)])(
  "adds an exercise named %s",
  async (name) => {
    await show();
    await fireEvent.changeText(nameField(), name);
    await fireEvent.press(button("Add set"));

    await fireEvent.press(button("Add exercise"));

    expect(onSave.mock.calls[0][0].activity).toBe(name);
  },
);

test("opens filled with the exercise being edited, with nothing to save", async () => {
  await show({ initialExercise: bench });

  expect(screen.getByRole("header", { name: "Edit exercise" })).toBeTruthy();
  expect(nameField().props.value).toBe("Bench Press");
  expect(closedSets()).toHaveLength(2);
  expect(isOff("Save changes")).toBe(true);
});

test("saves an edited exercise in the unit it had", async () => {
  await show({ initialExercise: bench });
  await fireEvent.press(closedSets()[1]);
  await fireEvent.changeText(screen.getByLabelText("Reps"), "6");
  await fireEvent.press(button("Save changes"));

  expect(onSave).toHaveBeenCalledWith({
    activity: "bench press",
    sets: [bench.sets[0], { ...bench.sets[1], reps: "6" }],
  });
});

test("saves 1 rep for a field that was left empty, and shows it", async () => {
  await show({ initialExercise: bench });
  await fireEvent.press(closedSets()[1]);
  await fireEvent(screen.getByLabelText("Reps"), "focus");
  await fireEvent(screen.getByLabelText("Reps"), "blur");
  await fireEvent.press(closedSets()[0]);
  await settle();

  // Its mark, as the first normal set, and its reps.
  expect(within(closedSets()[0]).getAllByText("1")).toHaveLength(2);
  await fireEvent.press(button("Save changes"));

  expect(onSave).toHaveBeenCalledWith({
    ...bench,
    sets: [bench.sets[0], { ...bench.sets[1], reps: "1" }],
  });
});

test("saves 1 rep also when the emptied set is still open", async () => {
  await show({ initialExercise: bench });
  await fireEvent.press(closedSets()[1]);
  await fireEvent(screen.getByLabelText("Reps"), "focus");
  await fireEvent(screen.getByLabelText("Reps"), "blur");
  await fireEvent.press(button("Save changes"));

  expect(onSave.mock.calls[0][0].sets[1]).toMatchObject({ reps: "1" });
});

test("asks for the name again when an edited one was cleared", async () => {
  await show({ initialExercise: bench });
  await fireEvent.changeText(nameField(), "");
  await fireEvent.press(button("Save changes"));

  expect(screen.getByText("Enter an exercise name to save it")).toBeTruthy();
});

test("cancels without saving, also with Android's back button", async () => {
  await show({ initialExercise: bench });
  await fireEvent.press(button("Cancel"));
  expect(onClose).toHaveBeenCalledTimes(1);

  await fireEvent(modalHost(), "requestClose");
  expect(onClose).toHaveBeenCalledTimes(2);
  expect(onSave).not.toHaveBeenCalled();
});

test("starts fresh each time it opens", async () => {
  const view = await show({ initialExercise: bench });
  await fireEvent.changeText(nameField(), "Something else");

  await view.rerender(modal({ visible: false, initialExercise: bench }));
  await view.rerender(modal({ initialExercise: squat }));
  await settle();
  expect(nameField().props.value).toBe("Squat");
  expect(closedSets()).toHaveLength(1);

  await view.rerender(modal({ visible: false }));
  await view.rerender(modal());
  await settle();
  expect(nameField().props.value).toBe("");
  expect(closedSets()).toHaveLength(0);
});

test("keeps what was typed when the day is drawn again", async () => {
  const view = await show({ initialExercise: bench });
  await fireEvent.changeText(nameField(), "Incline");

  await view.rerender(modal({ initialExercise: { ...bench } }));

  expect(nameField().props.value).toBe("Incline");
});
