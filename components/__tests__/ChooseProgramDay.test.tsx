/** Home's card of the followed program, where a tap on a day chooses it. */
import ChooseProgramDay from "@/components/ChooseProgramDay";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

const mockSelectDay = jest.fn();
let mockActive: { activeProgram?: unknown; programDay?: number };
jest.mock("@/context/ActiveProgramContext", () => ({
  useActiveProgramContext: () => ({
    isLoading: false,
    selectProgramDay: mockSelectDay,
    ...mockActive,
  }),
}));
jest.mock("@/components/exercise/ExerciseCard", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  return function MockExercise(props: { exercise: { activity: string } }) {
    return <MockText>{props.exercise.activity}</MockText>;
  };
});
jest.mock("@/components/modals/ProgramDetailsModal", () => () => null);
jest.mock("@gorhom/bottom-sheet", () => ({
  useBottomSheetModal: () => ({ dismissAll: jest.fn() }),
}));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const activeProgram = {
  id: "ppl",
  name: "Push Pull",
  days: [
    {
      isRestDay: false,
      label: { label: "P", description: "Push" },
      exercises: [{ activity: "bench press", sets: [] }],
    },
    { isRestDay: false, label: { label: "U", description: "Pull" } },
    { isRestDay: true },
  ],
};
const day = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  jest.clearAllMocks();
  mockActive = { activeProgram, programDay: 0 };
});

test("shows the program with the exercises of its current day", async () => {
  await render(<ChooseProgramDay />);

  expect(screen.getByTestId("program-card")).toBeTruthy();
  expect(screen.getByText("Day 1 · Push")).toBeTruthy();
  expect(screen.getByText("bench press")).toBeTruthy();
});

test("chooses another day, but not the current one again", async () => {
  await render(<ChooseProgramDay />);

  await fireEvent.press(day("Day 1, Push, current day"));
  expect(mockSelectDay).not.toHaveBeenCalled();

  await fireEvent.press(day("Day 3, Rest day"));
  expect(mockSelectDay).toHaveBeenCalledWith(2);
});

test.each([
  [1, "Day 2 · Pull", true],
  [2, "Day 3 · Rest day", false],
])("names day index %i without exercises", async (programDay, name, hasHint) => {
  mockActive = { activeProgram, programDay };
  await render(<ChooseProgramDay />);

  expect(screen.getByText(name)).toBeTruthy();
  expect(screen.queryByText("No exercises in this day") !== null).toBe(hasHint);
});

test("shows nothing without a program", async () => {
  mockActive = {};
  await render(<ChooseProgramDay />);

  expect(screen.toJSON()).toBeNull();
});
