/** The label of one date: the button on the page and the sheet it opens. */
import DateLabelAssignment from "@/components/calendar/DateLabelAssignment";
import { Colors } from "@/constants/Colors";
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import { Alert } from "react-native";

const PUSH = { id: "push", label: "💪", description: "Push" };
const PULL = { id: "pull", label: "🎣", description: "Pull" };

/** What the server has for the date. */
let mockAssigned: typeof PUSH | null;
let mockLabels: (typeof PUSH)[];
const mockDeleteLabel = jest.fn();
const mockAssign = jest.fn();
const mockUnassign = jest.fn();
jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: () => Promise.resolve(mockLabels),
  deleteLabel: (...args: unknown[]) => mockDeleteLabel(...args),
  getLabelAsignmentByDate: () => Promise.resolve(mockAssigned),
  asignLabelToDay: (...args: unknown[]) => mockAssign(...args),
  deleteAssignment: (...args: unknown[]) => mockUnassign(...args),
}));
const mockLogEvent = jest.fn();
jest.mock("@/lib/analytics/client", () => ({
  logEvent: (...args: unknown[]) => mockLogEvent(...args),
}));
const mockHandleMutationError = jest.fn();
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleMutationError: mockHandleMutationError,
    handleQueryError: jest.fn(),
  }),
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
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }),
}));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const pause = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

const page = (date = "2026-12-21", onCard = false) => (
  <DateLabelAssignment
    selectedDate={date}
    buttonText="Assign label"
    onCard={onCard}
  />
);

async function show(onCard = false) {
  const client = createTestQueryClient();
  const invalidate = jest.spyOn(client, "invalidateQueries");
  const view = await render(page(undefined, onCard), {
    wrapper: queryWrapper(client),
  });
  await pause();
  return { ...view, invalidate };
}

const button = (name: string) => screen.getByRole("button", { name });
const press = async (name: string) => {
  await fireEvent.press(button(name));
  await pause();
};
const sheetTitle = () => screen.queryByText("Monday’s label");

/** An answer that waits until the test gives it. */
function held(request: jest.Mock) {
  let finish: () => void = () => undefined;
  request.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  return async () => {
    finish();
    await pause();
  };
}

beforeEach(() => {
  mockAssigned = null;
  mockLabels = [PUSH, PULL];
  mockAssign.mockImplementation(async ({ labelId }) => {
    mockAssigned = labelId === "push" ? PUSH : PULL;
  });
  mockUnassign.mockImplementation(async () => {
    mockAssigned = null;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("shows the date on the button, and opens the sheet for that day", async () => {
  await show();
  expect(screen.getByText("DEC")).toBeTruthy();
  expect(screen.getByText("21")).toBeTruthy();
  expect(sheetTitle()).toBeNull();

  await press("Assign label");

  expect(sheetTitle()).toBeTruthy();
  expect(screen.queryByText("Remove")).toBeNull();
});

test("assigns a label and shows it on the button", async () => {
  const { invalidate } = await show();
  await press("Assign label");

  await press("Pull");

  expect(mockAssign.mock.calls[0][0]).toEqual({ date: "2026-12-21", labelId: "pull" });
  expect(mockLogEvent).toHaveBeenCalledWith("label_assigned", {});
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["labelAssignments"] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["labels", "prevExercises"] });
  expect(sheetTitle()).toBeNull();
  expect(button("Pull, change label")).toBeTruthy();
  expect(screen.queryByText("Assign label")).toBeNull();
});

test("is only as wide as the label it shows", async () => {
  mockAssigned = PUSH;
  await show();

  expect(button("Push, change label").props.className).toContain("self-start");
  // A name that grows would stretch the button on a device.
  const name = screen.getByText("Push").props.className.split(" ");
  expect(name).toContain("shrink");
  expect(name).not.toContain("grow");
  expect(name).not.toContain("flex-1");
});

test("is centred only where that is asked for", async () => {
  mockAssigned = PUSH;
  const { rerender } = await show();
  expect(button("Push, change label").props.className).not.toContain("self-center");

  await rerender(
    <DateLabelAssignment
      selectedDate="2026-12-21"
      buttonText="Assign label"
      isCentered
    />,
  );
  expect(button("Push, change label").props.className).toContain("self-center");
});

test("shows the choice while it is saved, and takes no other", async () => {
  mockAssigned = PUSH;
  const finish = held(mockAssign);
  await show();
  await press("Push, change label");

  await press("Pull");

  expect(button("Pull").props.accessibilityState).toMatchObject({
    selected: true,
    busy: true,
  });
  expect(button("Push").props.accessibilityState).toMatchObject({ selected: false });
  await press("Push");
  await press("Remove");
  expect(mockAssign).toHaveBeenCalledTimes(1);
  expect(mockUnassign).not.toHaveBeenCalled();

  await finish();
  expect(sheetTitle()).toBeNull();
});

test("saves one choice when two rows are tapped at once", async () => {
  await show();
  await press("Assign label");
  const taps = [button("Pull"), button("Push")].map((row) => row.props.onClick);

  await act(async () => taps.forEach((tap) => tap()));
  await pause();

  expect(mockAssign).toHaveBeenCalledTimes(1);
  expect(button("Pull, change label")).toBeTruthy();

  await press("Pull, change label");
  await press("Push");
  expect(mockAssign).toHaveBeenCalledTimes(2);
});

test("closes on the new label before the date has loaded again", async () => {
  mockAssigned = PUSH;
  mockAssign.mockResolvedValue(undefined);
  const { invalidate } = await show();
  invalidate.mockReturnValue(new Promise(() => {}));
  await press("Push, change label");

  await press("Pull");

  expect(sheetTitle()).toBeNull();
  expect(button("Pull, change label")).toBeTruthy();
});

test("keeps a label that is still loading to its own date", async () => {
  mockAssign.mockResolvedValue(undefined);
  const { invalidate, rerender } = await show();
  invalidate.mockReturnValue(new Promise(() => {}));
  await press("Assign label");
  await press("Pull");

  await rerender(page("2026-12-22"));
  await pause();

  expect(button("Assign label")).toBeTruthy();
});

test("just closes when the same label is chosen again", async () => {
  mockAssigned = PUSH;
  await show();
  await press("Push, change label");

  await press("Push");

  expect(mockAssign).not.toHaveBeenCalled();
  expect(sheetTitle()).toBeNull();
});

test("closes and keeps the old label when assigning fails", async () => {
  mockAssigned = PUSH;
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  mockAssign.mockRejectedValue(new Error("offline"));
  await show();
  await press("Push, change label");

  await press("Pull");

  expect(mockHandleMutationError).toHaveBeenCalledTimes(1);
  expect(sheetTitle()).toBeNull();
  expect(button("Push, change label")).toBeTruthy();
});

test("removes the label from the date", async () => {
  mockAssigned = PUSH;
  const { invalidate } = await show();
  await press("Push, change label");

  await press("Remove");

  expect(mockUnassign).toHaveBeenCalledWith("2026-12-21");
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["labelAssignments"] });
  expect(sheetTitle()).toBeNull();
  expect(button("Assign label")).toBeTruthy();
});

test("stays open when removing fails", async () => {
  mockAssigned = PUSH;
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  mockUnassign.mockRejectedValue(new Error("offline"));
  await show();
  await press("Push, change label");

  await press("Remove");

  expect(mockHandleMutationError).toHaveBeenCalledTimes(1);
  expect(sheetTitle()).toBeTruthy();
  expect(button("Remove")).toBeEnabled();
});

test("asks for a label again once the assigned one is deleted", async () => {
  mockAssigned = PUSH;
  mockDeleteLabel.mockImplementation(async (id) => {
    mockAssigned = null;
    mockLabels = [PULL];
    return { id };
  });
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  await show();
  await press("Push, change label");
  await press("Edit Push");
  expect(screen.queryByText("Remove")).toBeNull();

  await press("Delete label");
  const confirm = alert.mock.calls[0][2]?.find(({ text }) => text === "Delete");
  await act(async () => confirm?.onPress?.());
  await pause();

  expect(button("Assign label")).toBeTruthy();
  expect(sheetTitle()).toBeTruthy();
  expect(screen.queryByText("Remove")).toBeNull();
});

test.each([
  ["the page", false, Colors.light.cardBackground, Colors.light.background],
  ["a card", true, Colors.light.background, Colors.light.cardBackground],
])("stands out on %s", async (_name, onCard, surface, icon) => {
  await show(onCard);

  expect(button("Assign label")).toHaveStyle({ backgroundColor: surface });
  expect(screen.getByTestId("calendar-icon")).toHaveStyle({ backgroundColor: icon });
});
