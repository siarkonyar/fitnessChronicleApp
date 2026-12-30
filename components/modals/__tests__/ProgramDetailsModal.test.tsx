/** The program sheet: its days as an accordion that opens on the current one. */
import ProgramDetailsModal, {
  type ProgramDetailsModalProps,
} from "@/components/modals/ProgramDetailsModal";
import { Colors } from "@/constants/Colors";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React, { createRef } from "react";

jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
const mockSheetProps = jest.fn();
jest.mock("@/components/ThemedBottomSheetModal", () => {
  const { default: Sheet } = jest.requireActual(
    "@/components/ui/__tests__/sheetMock",
  );
  return function MockSheet(props: Record<string, unknown>) {
    mockSheetProps(props);
    return <Sheet {...props} />;
  };
});
const mockScrollTo = jest.fn();
jest.mock("@gorhom/bottom-sheet", () => {
  const { View } = jest.requireActual("react-native");
  const { useImperativeHandle } = jest.requireActual("react");
  const at = (y: number, height: number) => ({
    measureInWindow: (answer: (...frame: number[]) => void) =>
      answer(0, y, 390, height),
  });
  return {
    BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
    BottomSheetScrollView: ({
      ref,
      children,
    }: {
      ref?: React.Ref<unknown>;
      children: React.ReactNode;
    }) => {
      useImperativeHandle(ref, () => ({
        ...at(200, 600),
        getInnerViewRef: () => at(200, 2000),
        scrollTo: mockScrollTo,
      }));
      return <View>{children}</View>;
    },
  };
});
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }),
}));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

type Program = ProgramDetailsModalProps["program"];
type Day = Program["days"][number];

const day = (
  description: string,
  activity: string,
  sets: NonNullable<Day["exercises"]>[number]["sets"] = [
    { measure: "kg", setType: "normal", reps: "7-8" },
  ],
): Day => ({
  isRestDay: false,
  label: { label: description[0], description },
  exercises: [{ activity, sets }],
});

const program: Program = {
  id: "ppl",
  name: "Push Pull Legs",
  days: [
    day("Push", "bench press"),
    day("Pull", "barbell row", [
      { measure: "kg", setType: "warmup", value: "40", reps: "12-15" },
      { measure: "kg", setType: "normal", value: "60", reps: "9-10" },
      { measure: "time", setType: "normal", value: "90" },
    ]),
    { isRestDay: true },
    day("Legs", "squat"),
    { isRestDay: false },
  ],
};

async function present(props: Partial<ProgramDetailsModalProps> = {}) {
  const ref = createRef<BottomSheetModal>();
  await render(
    <ProgramDetailsModal
      ref={ref}
      program={program}
      onEdit={jest.fn()}
      {...props}
    />,
  );
  await act(async () => ref.current?.present());
  return ref;
}

/** Puts an open day, 300 high, this far below the start of the days. */
const placeOpenDayAt = (top: number) => {
  const { measureInWindow } = jest.requireActual(
    "@react-native/jest-preset/jest/MockNativeMethods",
  ).default;
  measureInWindow.mockImplementation((answer: (...frame: number[]) => void) =>
    answer(0, 200 + top, 390, 300),
  );
};

const button = (name: string) => screen.getByRole("button", { name });
/** The names of the days that are open. */
const openDays = () =>
  screen
    .getAllByRole("button", { name: /^Day / })
    .filter(({ props }) => props.accessibilityState?.expanded)
    .map(({ props }) => props.accessibilityLabel);
const afterSlide = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 350));
  });

beforeEach(() => {
  jest.clearAllMocks();
  placeOpenDayAt(0);
});

test("has the program's name and an Edit button on its head", async () => {
  const onEdit = jest.fn();
  await present({ onEdit });

  expect(screen.getByRole("header", { name: "Push Pull Legs" })).toBeTruthy();
  await fireEvent.press(button("Edit"));
  expect(onEdit).toHaveBeenCalledTimes(1);
});

test("opens above the sheet it was opened from", async () => {
  await present();

  expect(mockSheetProps.mock.lastCall[0].stackBehavior).toBe("push");
});

test("opens on the current day", async () => {
  await present({ currentDay: 1 });

  expect(openDays()).toEqual(["Day 2, Pull, current day"]);
  expect(screen.getAllByTestId("program-day-tile-band")[1]).toHaveStyle({
    backgroundColor: Colors.light.highlight,
  });
  expect(screen.getByText("Barbell Row")).toBeTruthy();
});

test("shows the reps of each set, without weight or unit", async () => {
  await present({ currentDay: 1 });

  expect(screen.getAllByTestId("set-row")).toHaveLength(3);
  expect(screen.getByText("12–15 reps")).toBeTruthy();
  expect(screen.getByText("9–10 reps")).toBeTruthy();
  expect(screen.getByText("? reps")).toBeTruthy();
  expect(screen.queryByText(/kg|40|60|90/)).toBeNull();
});

test("reads out that a rest day is the current day", async () => {
  await present({ currentDay: 2 });

  expect(screen.getByLabelText("Day 3, Rest day, current day")).toBeTruthy();
});

test.each([
  ["no day is the current one", undefined, 0],
  ["the current day is a rest day", 2, 1],
  ["the current day is no longer in the program", 9, 0],
])("has every day closed when %s", async (_name, currentDay, marked) => {
  await present({ currentDay });

  expect(openDays()).toEqual([]);
  expect(screen.queryByTestId("set-row")).toBeNull();
  expect(screen.queryAllByLabelText(/current day/)).toHaveLength(marked);
});

test("has one day open at a time, and closes it with a second tap", async () => {
  await present({ currentDay: 1 });

  await fireEvent.press(button("Day 4, Legs"));
  expect(openDays()).toEqual(["Day 4, Legs"]);

  await fireEvent.press(button("Day 4, Legs"));
  expect(openDays()).toEqual([]);
});

test("has nothing to open on a rest day", async () => {
  await present();

  expect(screen.getByText("Rest day")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Day 3, Rest day" })).toBeNull();
});

test("says when a day has no exercises", async () => {
  await present();

  await fireEvent.press(button("Day 5, Workout day"));

  expect(screen.getByText("No exercises yet")).toBeTruthy();
});

test("starts afresh the next time it is opened", async () => {
  const ref = await present({ currentDay: 1 });
  await fireEvent.press(button("Day 1, Push"));

  await act(async () => ref.current?.dismiss());
  await act(async () => ref.current?.present());

  expect(openDays()).toEqual(["Day 2, Pull, current day"]);
});

test("scrolls to a current day that is far down", async () => {
  placeOpenDayAt(700);
  await present({ currentDay: 3 });

  await waitFor(() =>
    expect(mockScrollTo).toHaveBeenCalledWith({ y: 408, animated: true }),
  );
});

test("scrolls to a current rest day that is far down", async () => {
  placeOpenDayAt(700);
  const days = [...program.days.slice(3), ...program.days.slice(0, 3)];
  await present({ program: { ...program, days }, currentDay: 4 });

  await waitFor(() =>
    expect(mockScrollTo).toHaveBeenCalledWith({ y: 408, animated: true }),
  );
});

test("stays at the top when the current day is one of the first", async () => {
  placeOpenDayAt(400);
  await present({ currentDay: 1 });

  await afterSlide();

  expect(mockScrollTo).not.toHaveBeenCalled();
});

test("scrolls to any day that is opened with a tap", async () => {
  placeOpenDayAt(400);
  await present();

  await fireEvent.press(button("Day 2, Pull"));

  await waitFor(() =>
    expect(mockScrollTo).toHaveBeenCalledWith({ y: 108, animated: true }),
  );
});
