/** The user's programs on Profile, in a card with a button to add one. */
import ProgramList from "@/components/lists/ProgramList";
import { Colors } from "@/constants/Colors";
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

const mockGetPrograms = jest.fn();
jest.mock("@/lib/firebase/program", () => ({
  getPrograms: () => mockGetPrograms(),
}));
const mockHandleQueryError = jest.fn();
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({ handleQueryError: mockHandleQueryError }),
}));
const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));
jest.mock("@/components/modals/ProgramDetailsModal", () => () => null);
jest.mock("@gorhom/bottom-sheet", () => ({
  useBottomSheetModal: () => ({ dismissAll: jest.fn() }),
}));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const PROGRAMS = ["Push Pull Legs", "Full body"].map((name, index) => ({
  id: `program-${index}`,
  name,
  days: [{ isRestDay: true }],
}));

const show = (props: React.ComponentProps<typeof ProgramList> = {}) =>
  render(<ProgramList {...props} />, {
    wrapper: queryWrapper(createTestQueryClient()),
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockGetPrograms.mockResolvedValue(PROGRAMS);
});

test("marks the active program, and has nothing to choose", async () => {
  await show({ activeProgramId: "program-1", currentDay: 0 });
  await screen.findByText("Full body");

  const [first, second] = screen.getAllByTestId("program-card");
  expect(first).toHaveStyle({ backgroundColor: Colors.light.text });
  expect(second).toHaveStyle({ backgroundColor: Colors.light.highlight });
  expect(screen.queryByRole("button", { name: "Full body" })).toBeNull();
});

test("keeps its headings and its button", async () => {
  await show();
  await screen.findByText("Full body");

  expect(screen.getByText("Your Programs")).toBeTruthy();
  await fireEvent.press(screen.getByText("Create Program"));
  expect(mockPush).toHaveBeenCalledWith("/(screens)/createProgram");
});

test("says when there are no programs", async () => {
  mockGetPrograms.mockResolvedValue([]);
  await show();

  expect(await screen.findByText("No programs yet")).toBeTruthy();
  expect(screen.getByText("Create Program")).toBeTruthy();
});

test("reports programs that cannot be read", async () => {
  const failure = new Error("unavailable");
  mockGetPrograms.mockRejectedValue(failure);
  await show();

  expect(await screen.findByText("No programs yet")).toBeTruthy();
  expect(mockHandleQueryError).toHaveBeenCalledWith(failure);
});
