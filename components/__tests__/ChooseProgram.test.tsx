/** The sheet that chooses the program to follow, opened from Home. */
import ChooseProgram from "@/components/ChooseProgram";
import { Colors } from "@/constants/Colors";
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import React from "react";

const mockGetPrograms = jest.fn();
jest.mock("@/lib/firebase/program", () => ({
  getPrograms: () => mockGetPrograms(),
}));
interface ChoiceOptions {
  onSuccess: () => void;
}
const mockSelect = jest.fn();
const mockUnselect = jest.fn();
let mockActive: { activeProgram?: { id: string; name: string }; programDay?: number };
jest.mock("@/context/ActiveProgramContext", () => ({
  useActiveProgramContext: () => ({
    ...mockActive,
    selectProgram: mockSelect,
    removeProgramSelection: mockUnselect,
  }),
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({ handleQueryError: jest.fn() }),
}));
const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));
jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("@/components/ThemedBottomSheetModal", () =>
  jest.requireActual("@/components/ui/__tests__/sheetMock"),
);
jest.mock("@/components/modals/ProgramDetailsModal", () => () => null);
jest.mock("@gorhom/bottom-sheet", () => {
  const { View } = jest.requireActual("react-native");
  return {
    useBottomSheetModal: () => ({ dismissAll: jest.fn() }),
    BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
    BottomSheetScrollView: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }),
}));
jest.mock("@react-native-masked-view/masked-view", () => () => null);
jest.mock("expo-linear-gradient", () => ({ LinearGradient: () => null }));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const PROGRAMS = ["Push Pull Legs", "Full body"].map((name, index) => ({
  id: `program-${index}`,
  name,
  days: [{ isRestDay: false }, { isRestDay: true }],
}));

const pause = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

async function openSheet() {
  await render(<ChooseProgram />, {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  await fireEvent.press(
    screen.getAllByText(
      mockActive.activeProgram?.name.toUpperCase() ?? "Choose Program",
    )[0],
  );
  await pause();
}

const button = (name: string) => screen.getByRole("button", { name });
const title = () => screen.queryByRole("header", { name: "Choose program" });
const footer = () => screen.queryByTestId("sheet-footer");

beforeEach(() => {
  jest.clearAllMocks();
  mockActive = {};
  mockGetPrograms.mockResolvedValue(PROGRAMS);
  mockSelect.mockImplementation((_id: string, { onSuccess }: ChoiceOptions) =>
    onSuccess(),
  );
  mockUnselect.mockImplementation((_none: undefined, { onSuccess }: ChoiceOptions) =>
    onSuccess(),
  );
});

test("can be touched over 44 points, though it is drawn 33 high", async () => {
  await render(<ChooseProgram />, {
    wrapper: queryWrapper(createTestQueryClient()),
  });

  let trigger = screen.getAllByText("Choose Program")[0];
  while (!trigger.props.hitSlop && trigger.parent) trigger = trigger.parent;

  const { top = 0, bottom = 0 } = trigger.props.hitSlop ?? {};
  expect(33 + top + bottom).toBeGreaterThanOrEqual(44);
});

test("lists the programs, with none marked and nothing to unselect", async () => {
  await openSheet();

  expect(title()).toBeTruthy();
  expect(button("Push Pull Legs")).toBeTruthy();
  expect(button("Full body")).toBeTruthy();
  expect(screen.queryByText("Unselect")).toBeNull();
  screen
    .getAllByTestId("program-card")
    .forEach((card) =>
      expect(card).toHaveStyle({ backgroundColor: Colors.light.text }),
    );
});

test("chooses a program and closes", async () => {
  await openSheet();

  await fireEvent.press(button("Full body"));

  expect(mockSelect).toHaveBeenCalledWith("program-1", expect.anything());
  expect(title()).toBeNull();
});

test("chooses a program with its select icon and closes", async () => {
  await openSheet();

  await fireEvent.press(button("Select Full body"));

  expect(mockSelect).toHaveBeenCalledWith("program-1", expect.anything());
  expect(title()).toBeNull();
});

test("only closes when the program is already followed", async () => {
  mockActive = { activeProgram: PROGRAMS[1], programDay: 1 };
  await openSheet();

  await fireEvent.press(button("Full body"));

  // Choosing it again would start it over on its first day.
  expect(mockSelect).not.toHaveBeenCalled();
  expect(title()).toBeNull();
});

test("stays open when the choice could not be saved", async () => {
  mockSelect.mockImplementation(() => undefined);
  await openSheet();

  await fireEvent.press(button("Full body"));

  expect(title()).toBeTruthy();
});

test("marks the active program and its current day", async () => {
  mockActive = { activeProgram: PROGRAMS[1], programDay: 1 };
  await openSheet();

  const [first, second] = screen.getAllByTestId("program-card");
  expect(first).toHaveStyle({ backgroundColor: Colors.light.text });
  expect(second).toHaveStyle({ backgroundColor: Colors.light.highlight });
  expect(within(second).getAllByTestId("program-day-tile-band")[1]).toHaveStyle(
    { backgroundColor: Colors.light.highlight },
  );
  expect(screen.queryByText("Currently following")).toBeNull();
});

test("unselects the active program and closes", async () => {
  mockActive = { activeProgram: PROGRAMS[1], programDay: 0 };
  await openSheet();

  await fireEvent.press(button("Unselect"));

  expect(mockUnselect).toHaveBeenCalledTimes(1);
  expect(title()).toBeNull();
});

test("closes and opens the create page from below the programs", async () => {
  await openSheet();

  await fireEvent.press(within(footer()!).getByText("Create program"));

  expect(title()).toBeNull();
  expect(mockPush).toHaveBeenCalledWith("/(screens)/createProgram");
});

test("offers to create the first program", async () => {
  mockGetPrograms.mockResolvedValue([]);
  await openSheet();

  expect(screen.getByText("No programs yet")).toBeTruthy();
  expect(
    screen.getByText("Create a program to plan your training week."),
  ).toBeTruthy();
  expect(footer()).toBeNull();

  await fireEvent.press(screen.getByText("Create program"));
  expect(title()).toBeNull();
  expect(mockPush).toHaveBeenCalledWith("/(screens)/createProgram");
});
