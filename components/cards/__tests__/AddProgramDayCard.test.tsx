/** A day of the program form: its label or rest, its exercises, its sheets. */
import AddProgramDayCard, {
  type AddProgramDayCardProps,
} from "@/components/cards/AddProgramDayCard";
import { Colors } from "@/constants/Colors";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import type { FormDay } from "@/lib/programForm";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import React from "react";

jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: () =>
    Promise.resolve([
      { id: "push", label: "💪", description: "Push" },
      { id: "pull", label: "🎣", description: "Pull" },
    ]),
}));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleMutationError: jest.fn(),
    handleQueryError: jest.fn(),
  }),
}));
let mockTheme: "light" | "dark" = "light";
jest.mock("@/hooks/useColorScheme", () => ({ useColorScheme: () => mockTheme }));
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
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }),
}));
const mockExerciseSheet = jest.fn();
jest.mock("@/components/modals/AddProgramExerciseModal", () => {
  return function MockExerciseSheet(props: object) {
    mockExerciseSheet(props);
    return null;
  };
});
jest.mock("@expo/vector-icons", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  const MockIcon = ({ name }: { name: string }) => (
    <MockText>{`icon:${name}`}</MockText>
  );
  return { Feather: MockIcon, FontAwesome6: MockIcon };
});
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const PULL = { label: "🎣", description: "pull " };
const ROW = {
  id: 11,
  exercise: {
    activity: "barbell row",
    sets: [
      { measure: "kg" as const, setType: "warmup" as const, reps: "12-15" },
      { measure: "kg" as const, setType: "normal" as const, reps: "9-10" },
      { measure: "kg" as const, setType: "failedpr" as const, reps: "1" },
      { measure: "kg" as const, setType: "normal" as const, reps: "7-8" },
    ],
  },
};
const PULLDOWN = {
  id: 12,
  exercise: {
    activity: "lat pulldown",
    sets: [{ measure: "kg" as const, setType: "normal" as const, reps: "10" }],
  },
};

const EMPTY: FormDay = { id: 1, day: { isRestDay: false } };
const FULL: FormDay = {
  id: 1,
  day: { isRestDay: false, label: PULL },
  exercises: [ROW, PULLDOWN],
};
const REST: FormDay = { ...FULL, day: { ...FULL.day, isRestDay: true } };

const actions = {
  onChooseLabel: jest.fn(),
  onToggleRest: jest.fn(),
  onSaveExercise: jest.fn(),
  onRemoveExercise: jest.fn(),
  onDelete: jest.fn(),
};
const card = (props: Partial<AddProgramDayCardProps> = {}) => (
  <AddProgramDayCard number={2} day={FULL} {...actions} {...props} />
);
const show = (props?: Partial<AddProgramDayCardProps>) =>
  render(card(props), { wrapper: queryWrapper(createTestQueryClient()) });

const pause = (ms = 20) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
const button = (name: string) => screen.getByRole("button", { name });
const press = async (name: string) => {
  await fireEvent.press(button(name));
  await pause();
};
const isSelected = (name: string) =>
  button(name).props.accessibilityState?.selected;
const sheetTitle = () => screen.queryByText("Choose label");
const exerciseSheet = () => mockExerciseSheet.mock.lastCall?.[0];

beforeEach(() => {
  mockTheme = "light";
  jest.clearAllMocks();
});

describe("the head", () => {
  test("names the day and deletes it", async () => {
    await show();

    expect(screen.getByRole("header", { name: "Day 2" })).toBeTruthy();
    await press("Delete day 2");

    expect(actions.onDelete).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["light", Colors.light.text],
    ["dark", Colors.dark.inputBackground],
  ] as const)("is dark in the %s theme", async (theme, color) => {
    mockTheme = theme;
    await show();

    const frame = screen.getByTestId("program-form-day");
    expect(frame).toHaveStyle({ backgroundColor: color });
    expect(frame.props.className).toBe("px-[2px] pb-[2px] rounded-[28px]");
  });
});

describe("the label", () => {
  test("is asked for on a day without one", async () => {
    await show({ day: EMPTY });

    expect(button("Assign label")).toBeTruthy();
    expect(screen.getByText("DAY")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
  });

  test("shows once there is one, and marks the user's own in the sheet", async () => {
    await show();
    await press("pull , change label");

    expect(sheetTitle()).toBeTruthy();
    expect(isSelected("Pull")).toBe(true);
    expect(isSelected("Push")).toBe(false);
    expect(isSelected("Rest day")).toBe(false);
  });

  test.each([
    ["a label", FULL, "pull , change label"],
    ["a rest day", REST, "Rest day, change label"],
  ])("fills the card with %s", async (_name, day, name) => {
    await show({ day });

    const { className } = button(name).props;
    expect(className).toContain("w-full");
    expect(className).not.toContain("self-");
  });

  test("is handed over from the sheet, which closes", async () => {
    await show({ day: EMPTY });
    await press("Assign label");

    await press("Pull");

    expect(actions.onChooseLabel).toHaveBeenCalledTimes(1);
    expect(actions.onChooseLabel.mock.calls[0][0]).toMatchObject({
      label: "🎣",
      description: "Pull",
    });
    expect(sheetTitle()).toBeNull();
  });
});

describe("a rest day", () => {
  test("shows only that it is one", async () => {
    await show({ day: REST });

    expect(button("Rest day, change label")).toBeTruthy();
    expect(screen.getByText("icon:moon")).toBeTruthy();
    expect(screen.queryByText("barbell row")).toBeNull();
    expect(screen.queryByText("Add exercise")).toBeNull();
  });

  test("is checked in the sheet, and no label is chosen", async () => {
    await show({ day: REST });
    await press("Rest day, change label");

    expect(isSelected("Rest day")).toBe(true);
    expect(isSelected("Pull")).toBe(false);
  });

  test("is switched on and off by the pill, which closes the sheet", async () => {
    await show();
    await press("pull , change label");

    await press("Rest day");

    expect(actions.onToggleRest).toHaveBeenCalledTimes(1);
    expect(sheetTitle()).toBeNull();
  });

  test("is switched once by two quick taps, and again the next time", async () => {
    await show();
    await press("pull , change label");
    const { onClick } = button("Rest day").props;

    await act(async () => {
      onClick();
      onClick();
    });
    expect(actions.onToggleRest).toHaveBeenCalledTimes(1);

    await press("pull , change label");
    await press("Rest day");
    expect(actions.onToggleRest).toHaveBeenCalledTimes(2);
  });

  test("slides its exercises away and back", async () => {
    const view = await show();

    await view.rerender(card({ day: REST }));
    await pause(350);
    expect(screen.queryByText("barbell row")).toBeNull();

    await view.rerender(card());
    expect(screen.getByText("barbell row")).toBeTruthy();
  });
});

describe("the exercises", () => {
  test("list each set's mark and reps, without a weight or unit", async () => {
    await show();

    const rows = screen.getAllByTestId("program-form-set");
    expect(rows).toHaveLength(5);
    const expected = [
      ["W", "12–15 reps"],
      ["1", "9–10 reps"],
      ["FPR", "1 reps"],
      ["2", "7–8 reps"],
      ["1", "10 reps"],
    ];
    expected.forEach(([mark, reps], index) => {
      expect(within(rows[index]).getByText(mark)).toBeTruthy();
      expect(within(rows[index]).getByText(reps)).toBeTruthy();
    });
    expect(screen.queryByText(/kg/)).toBeNull();
  });

  test("are read out set by set, under their names", async () => {
    await show();

    expect(screen.getByRole("header", { name: "barbell row" })).toBeTruthy();
    const sets = screen.getAllByTestId("program-form-set");
    expect(sets.every((set) => set.props.accessible)).toBe(true);
    expect(sets.map((set) => set.props.accessibilityLabel)).toEqual([
      "Warmup, 12–15 reps",
      "1, 9–10 reps",
      "Failed PR attempt, 1 reps",
      "2, 7–8 reps",
      "1, 10 reps",
    ]);
  });

  test("slide the room above them along with the first and the last", async () => {
    // Hidden from screen readers while it slides shut.
    const room = () =>
      screen.queryByTestId("program-form-exercises-room", {
        includeHiddenElements: true,
      });
    const view = await show({ day: { ...FULL, exercises: [] } });
    const list = () => screen.getByTestId("program-form-exercises");
    expect(list().props.className).toBe("px-[14px]");
    expect(room()).toBeNull();

    await view.rerender(card({ day: { ...FULL, exercises: [ROW] } }));
    expect(room()?.props.className).toBe("h-[4px]");

    await view.rerender(card({ day: { ...FULL, exercises: [] } }));
    expect(room()).toBeTruthy();
    await pause(350);
    expect(room()).toBeNull();
  });

  test("colour the marks by their type", async () => {
    await show();
    const [warmup, normal] = screen.getAllByTestId("program-form-set-mark");
    const { secondary, mutedText } = Colors.light;

    expect(warmup).toHaveStyle({ backgroundColor: `${secondary}22` });
    expect(screen.getByText("W")).toHaveStyle({ color: secondary });
    expect(normal).toHaveStyle({ backgroundColor: `${mutedText}22` });
    expect(warmup.props.className).toContain(
      "min-w-[28px] h-[20px] px-[3px] rounded-[4px]",
    );
  });

  test("say so when a set of the coach has no reps", async () => {
    const plank = {
      id: 13,
      exercise: {
        activity: "plank",
        sets: [
          { measure: "time" as const, setType: "normal" as const, value: "60" },
        ],
      },
    };
    await show({ day: { ...FULL, exercises: [plank] } });

    expect(screen.getByText("? reps")).toBeTruthy();
  });

  test("are removed one by one, sliding shut", async () => {
    const view = await show();
    await press("Delete Barbell Row");
    expect(actions.onRemoveExercise).toHaveBeenCalledWith(11);

    await view.rerender(card({ day: { ...FULL, exercises: [PULLDOWN] } }));
    await pause(350);

    expect(screen.queryByText("barbell row")).toBeNull();
    expect(screen.getByText("lat pulldown")).toBeTruthy();
  });
});

describe("the exercise sheet", () => {
  test("opens empty for a new exercise, and hands it over", async () => {
    await show();
    expect(exerciseSheet()).toMatchObject({ visible: false, dayNumber: 2 });

    await press("Add exercise");
    expect(exerciseSheet()).toMatchObject({ visible: true });
    expect(exerciseSheet().initialExercise).toBeUndefined();

    await act(async () => exerciseSheet().onSave(PULLDOWN.exercise));
    expect(actions.onSaveExercise).toHaveBeenCalledWith(
      null,
      PULLDOWN.exercise,
    );
  });

  test("opens on the exercise to edit, and closes", async () => {
    await show();
    await press("Edit Lat Pulldown");
    expect(exerciseSheet()).toMatchObject({
      visible: true,
      initialExercise: PULLDOWN.exercise,
    });

    await act(async () => exerciseSheet().onSave(ROW.exercise));
    expect(actions.onSaveExercise).toHaveBeenCalledWith(12, ROW.exercise);

    await act(async () => exerciseSheet().onClose());
    expect(exerciseSheet()).toMatchObject({ visible: false });
  });
});
