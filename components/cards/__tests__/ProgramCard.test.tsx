/** A program as a card: its name on a dark head, its days as small tiles. */
import ProgramCard, { type ProgramCardProps } from "@/components/cards/ProgramCard";
import { Colors } from "@/constants/Colors";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import React from "react";

const mockDismissAll = jest.fn();
const mockPush = jest.fn();
const mockPresent = jest.fn();
const mockDetailsProps = jest.fn();
jest.mock("@gorhom/bottom-sheet", () => ({
  useBottomSheetModal: () => ({ dismissAll: mockDismissAll }),
}));
jest.mock("expo-router", () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));
jest.mock("@/components/modals/ProgramDetailsModal", () => {
  const { useImperativeHandle } = jest.requireActual("react");
  return function MockDetails(props: { ref: React.Ref<unknown> }) {
    const { ref } = props;
    mockDetailsProps(props);
    useImperativeHandle(ref, () => ({ present: mockPresent }));
    return null;
  };
});
let mockTheme: "light" | "dark" = "light";
jest.mock("@/hooks/useColorScheme", () => ({ useColorScheme: () => mockTheme }));
jest.mock("@expo/vector-icons", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  const MockIcon = ({ name }: { name: string }) => (
    <MockText>{`icon:${name}`}</MockText>
  );
  return { Feather: MockIcon, FontAwesome6: MockIcon };
});
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const work = (label: string) => ({
  isRestDay: false,
  label: { label, description: `Label ${label}` },
});
const REST = { isRestDay: true };

const program = {
  id: "ppl",
  name: "Push pull LEGS",
  days: [work("💪"), work("U"), REST],
};

const show = (props: Partial<ProgramCardProps> = {}) =>
  render(<ProgramCard program={program} {...props} />);

const card = () => screen.getByTestId("program-card");
const tiles = () => screen.getAllByTestId("program-day-tile");
const bands = () => screen.getAllByTestId("program-day-tile-band");
const button = (name: string) => screen.getByRole("button", { name });
const details = () => button("Push pull LEGS details");

beforeEach(() => {
  mockTheme = "light";
  jest.clearAllMocks();
});

test("shows the name as it is saved, and a tile for each day", async () => {
  await show();

  expect(screen.getByText("Push pull LEGS")).toBeTruthy();
  expect(tiles()).toHaveLength(3);
  expect(within(tiles()[0]).getByText("1")).toBeTruthy();
  expect(within(tiles()[0]).getByText("💪")).toBeTruthy();
  expect(within(tiles()[1]).getByText("U")).toBeTruthy();
  expect(within(tiles()[2]).getByText("3")).toBeTruthy();
  expect(within(tiles()[2]).getByText("icon:moon")).toBeTruthy();
});

test("shows the number of a day without a label", async () => {
  await show({ program: { ...program, days: [REST, { isRestDay: false }] } });

  expect(within(tiles()[1]).getAllByText("2")).toHaveLength(2);
});

test.each([
  ["light" as const, Colors.light.text, Colors.light.text],
  ["dark" as const, Colors.dark.inputBackground, `${Colors.dark.text}29`],
])("has a dark head in the %s theme", async (theme, head, band) => {
  mockTheme = theme;
  await show();

  expect(card()).toHaveStyle({ backgroundColor: head });
  bands().forEach((top) => expect(top).toHaveStyle({ backgroundColor: band }));
});

test("is orange when active, and so is the current day", async () => {
  await show({ isActive: true, currentDay: 1 });

  expect(card()).toHaveStyle({ backgroundColor: Colors.light.highlight });
  expect(bands()[0]).toHaveStyle({ backgroundColor: Colors.light.text });
  expect(bands()[1]).toHaveStyle({ backgroundColor: Colors.light.highlight });
});

test("marks no day of a program that is not active", async () => {
  await show({ isActive: false, currentDay: 1 });

  expect(bands()[1]).toHaveStyle({ backgroundColor: Colors.light.text });
});

test("marks no day when the program got shorter than the current day", async () => {
  await show({ isActive: true, currentDay: 3 });

  bands().forEach((band) =>
    expect(band).toHaveStyle({ backgroundColor: Colors.light.text }),
  );
  expect(details().props.accessibilityValue.text).not.toContain("current day");
  expect(mockDetailsProps.mock.lastCall[0].currentDay).toBeUndefined();
});

test("reads out its days, and which one is the current one", async () => {
  const days = [work("💪"), work("U"), REST, { isRestDay: false }];
  const { rerender } = await show({ program: { ...program, days } });
  expect(details().props.accessibilityValue).toEqual({
    text: "Day 1, Label 💪. Day 2, Label U. Day 3, Rest day. Day 4, Workout day",
  });

  await rerender(<ProgramCard program={program} isActive currentDay={1} />);
  expect(details().props.accessibilityValue).toEqual({
    text: "Day 1, Label 💪. Day 2, Label U, current day. Day 3, Rest day",
  });
});

test("puts seven days in a row, all of the same width", async () => {
  await show({ program: { ...program, days: Array(10).fill(REST) } });

  const rows = screen.getAllByTestId("program-day-row");
  expect(rows).toHaveLength(2);
  expect(rows.map((row) => row.children.length)).toEqual([7, 7]);
  expect(within(rows[0]).getAllByTestId("program-day-tile")).toHaveLength(7);
  expect(within(rows[1]).getAllByTestId("program-day-tile")).toHaveLength(3);
});

test("chooses the program with a tap on its head", async () => {
  const onChoose = jest.fn();
  await show({ onChoose, isActive: true });

  expect(button("Push pull LEGS").props.accessibilityState).toMatchObject({
    selected: true,
  });
  await fireEvent.press(button("Push pull LEGS"));

  expect(onChoose).toHaveBeenCalledWith("ppl");
  expect(mockPresent).not.toHaveBeenCalled();
});

test.each([
  [false, "icon:circle"],
  [true, "icon:check-circle"],
])("chooses the program with its select icon (active: %s)", async (isActive, icon) => {
  const onChoose = jest.fn();
  await show({ onChoose, isActive });

  const select = button("Select Push pull LEGS");
  expect(within(select).getByText(icon)).toBeTruthy();
  expect(select.props.accessibilityState).toMatchObject({ selected: isActive });
  await fireEvent.press(select);

  expect(onChoose).toHaveBeenCalledWith("ppl");
});

test("has no button on its head when there is nothing to choose", async () => {
  await show();

  expect(screen.queryByRole("button", { name: "Push pull LEGS" })).toBeNull();
  expect(screen.queryByRole("button", { name: /^Select/ })).toBeNull();
});

test("opens the program sheet with a tap on the days", async () => {
  const onChoose = jest.fn();
  await show({ onChoose });

  await fireEvent.press(button("Push pull LEGS details"));

  expect(mockPresent).toHaveBeenCalledTimes(1);
  expect(onChoose).not.toHaveBeenCalled();
});

test("chooses a day with a tap on its tile", async () => {
  const onChooseDay = jest.fn();
  await show({ isActive: true, currentDay: 1, onChooseDay });

  expect(
    button("Day 2, Label U, current day").props.accessibilityState,
  ).toMatchObject({ selected: true });
  await fireEvent.press(button("Day 3, Rest day"));

  expect(onChooseDay).toHaveBeenCalledWith(2);
  expect(screen.queryByRole("button", { name: /details/ })).toBeNull();
});

test("closes every sheet and opens the edit page with the pencil", async () => {
  await show();

  await fireEvent.press(button("Edit Push pull LEGS"));

  expect(mockDismissAll).toHaveBeenCalledTimes(1);
  expect(mockPush).toHaveBeenCalledWith({
    pathname: "/(screens)/editProgram",
    params: { program: JSON.stringify(program) },
  });
});

test("opens nothing for a program without days", async () => {
  await show({ program: { ...program, days: [] } });

  expect(screen.getByText("No days yet")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /details/ })).toBeNull();
});

test("offers no way to delete the program", async () => {
  await show();

  expect(screen.getAllByRole("button")).toHaveLength(2);
  expect(screen.queryByText("icon:trash-2")).toBeNull();
});
