/** The user's labels: rows, the editor that opens in place, and "Add label". */
import LabelList, { type LabelListProps } from "@/components/lists/LabelList";
import {
  accentedElements,
  readableText,
  type RenderedTree,
} from "@/components/ui/__tests__/skeletonTestUtils";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import { useLabelEditing } from "@/hooks/useLabelEditing";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { Alert, Text } from "react-native";

const mockGetAllLabels = jest.fn();
const mockAddLabel = jest.fn();
const mockEditLabel = jest.fn();
const mockDeleteLabel = jest.fn();
jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: () => mockGetAllLabels(),
  addLabel: (...args: unknown[]) => mockAddLabel(...args),
  editLabel: (...args: unknown[]) => mockEditLabel(...args),
  deleteLabel: (...args: unknown[]) => mockDeleteLabel(...args),
}));
const mockLogEvent = jest.fn();
jest.mock("@/lib/analytics/client", () => ({
  logEvent: (...args: unknown[]) => mockLogEvent(...args),
}));
const mockHandleMutationError = jest.fn();
const mockHandleQueryError = jest.fn();
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleMutationError: mockHandleMutationError,
    handleQueryError: mockHandleQueryError,
  }),
}));
jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("@gorhom/bottom-sheet", () => ({ BottomSheetTextInput: () => null }));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const PUSH = { id: "push", label: "💪", description: "Push" };
const PULL = { id: "pull", label: "P", description: "Pull" };

type ListProps = Omit<LabelListProps, "editing"> & { opensWhenEmpty?: boolean };

function List({ opensWhenEmpty, ...props }: ListProps) {
  return <LabelList {...props} editing={useLabelEditing({ opensWhenEmpty })} />;
}

/** Time for answers to arrive and render, well within one slide. */
const pause = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

async function show(props: ListProps = {}) {
  const client = createTestQueryClient();
  const invalidate = jest.spyOn(client, "invalidateQueries");
  await render(<List {...props} />, { wrapper: queryWrapper(client) });
  await pause();
  return { invalidate, client };
}

const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => fireEvent.press(button(name));
const symbolField = () => screen.getByLabelText("Symbol, one letter or emoji");
const nameField = () => screen.getByLabelText("Label name");
const type = (field: ReturnType<typeof nameField>, text: string) =>
  fireEvent.changeText(field, text);
const isGone = (label: string) =>
  waitFor(() => expect(screen.queryByLabelText(label)).toBeNull());

beforeEach(() => {
  mockGetAllLabels.mockResolvedValue([PUSH, PULL]);
  mockAddLabel.mockResolvedValue(undefined);
  mockEditLabel.mockImplementation((id, label) => Promise.resolve({ id, ...label }));
  mockDeleteLabel.mockImplementation((id) => Promise.resolve({ id }));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("chooses a label by its row, and marks the chosen one", async () => {
  const onChoose = jest.fn();
  await show({ onChoose, chosenId: "pull" });

  expect(button("Push").props.accessibilityState).toMatchObject({ selected: false });
  expect(button("Pull").props.accessibilityState).toMatchObject({ selected: true });

  await press("Push");
  expect(onChoose).toHaveBeenCalledWith(PUSH);
});

test("has plain rows where there is nothing to choose", async () => {
  await show();

  expect(screen.getByText("Push")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Push" })).toBeNull();
  expect(button("Edit Push")).toBeTruthy();
});

test("takes no choice while one is being saved", async () => {
  const onChoose = jest.fn();
  await show({ onChoose, chosenId: "pull", isSaving: true });

  await press("Push");

  expect(onChoose).not.toHaveBeenCalled();
  expect(button("Pull").props.accessibilityState).toMatchObject({ busy: true });
});

test("edits a label in place of its row, starting with its name", async () => {
  const { invalidate } = await show();

  await press("Edit Push");

  expect(symbolField().props.value).toBe("💪");
  expect(symbolField().props.autoFocus).toBe(false);
  expect(nameField().props.value).toBe("Push");
  expect(nameField().props.autoFocus).toBe(true);
  await waitFor(() => expect(screen.queryByText("Push")).toBeNull());

  mockGetAllLabels.mockResolvedValue([{ ...PUSH, description: "Chest" }, PULL]);
  await type(nameField(), " Chest ");
  await press("Save label");
  await pause();

  expect(mockEditLabel).toHaveBeenCalledWith("push", { label: "💪", description: "Chest" });
  for (const queryKey of [["labels", "push"], ["labels"], ["labelAssignments"]]) {
    expect(invalidate).toHaveBeenCalledWith({ queryKey });
  }
  expect(screen.getByText("Chest")).toBeTruthy();
  await isGone("Label name");
});

test("opens one editor at a time", async () => {
  await show();

  await press("Edit Push");
  await press("Edit Pull");
  await waitFor(() => expect(screen.getAllByText("Edit label")).toHaveLength(1));
  expect(nameField().props.value).toBe("Pull");

  await press("Add label");
  await waitFor(() => expect(screen.queryByText("Edit label")).toBeNull());
  expect(screen.getByText("New label")).toBeTruthy();

  await press("Edit Push");
  await waitFor(() => expect(screen.queryByText("New label")).toBeNull());
  expect(nameField().props.value).toBe("Push");
});

test("starts each edit from the saved label, even right after a cancel", async () => {
  await show();

  await press("Edit Push");
  await type(nameField(), "Chest");
  await press("Cancel");
  await press("Edit Push");

  expect(nameField().props.value).toBe("Push");
});

test("keeps the last letter or emoji typed as the symbol", async () => {
  await show();
  await press("Add label");

  await type(symbolField(), "p");
  expect(symbolField().props.value).toBe("P");
  await type(symbolField(), "P👩🏽‍🚀");
  expect(symbolField().props.value).toBe("👩🏽‍🚀");
  await type(symbolField(), "");
  expect(symbolField().props.value).toBe("");
});

test("adds a label once both fields are filled", async () => {
  const { invalidate } = await show();
  await press("Add label");
  expect(symbolField().props.autoFocus).toBe(true);
  expect(nameField().props.autoFocus).toBe(false);
  expect(nameField().props.maxLength).toBe(100);
  // The row that opened the form is gone; this is the form's own button.
  await waitFor(() => expect(screen.getAllByText("Add label")).toHaveLength(1));

  await press("Add label");
  expect(mockAddLabel).not.toHaveBeenCalled();
  await type(symbolField(), "c");
  await type(nameField(), "   ");
  expect(button("Add label")).toBeDisabled();

  await type(nameField(), " Core ");
  await press("Add label");
  await pause();

  expect(mockAddLabel.mock.calls[0][0]).toEqual({
    label: "C",
    description: "Core",
    dates: [],
  });
  expect(mockLogEvent).toHaveBeenCalledWith("label_created", {});
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["labels"] });
  await isGone("Label name");
  expect(button("Add label")).toBeEnabled();
});

test("saves once for two quick taps, and is off meanwhile", async () => {
  mockAddLabel.mockReturnValue(new Promise(() => {}));
  await show();
  await press("Add label");
  await waitFor(() => expect(screen.getAllByText("Add label")).toHaveLength(1));
  await type(symbolField(), "C");
  await type(nameField(), "Core");
  const { onClick } = button("Add label").props;

  await act(async () => {
    onClick();
    onClick();
  });
  await pause();

  expect(mockAddLabel).toHaveBeenCalledTimes(1);
  expect(button("Add label")).toBeDisabled();
});

test.each([
  ["Add label", mockAddLabel],
  ["Save label", mockEditLabel],
])("keeps what was typed when %s fails", async (save, request) => {
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  request.mockRejectedValue(new Error("offline"));
  await show();
  await press(save === "Add label" ? save : "Edit Push");
  await waitFor(() => expect(screen.getAllByText(save)).toHaveLength(1));
  await type(symbolField(), "C");
  await type(nameField(), "Core");

  await press(save);
  await pause();

  expect(mockHandleMutationError).toHaveBeenCalledTimes(1);
  expect(symbolField().props.value).toBe("C");
  expect(nameField().props.value).toBe("Core");
  expect(button(save)).toBeEnabled();
});

test("deletes a label only once that is confirmed", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  const { invalidate } = await show();
  await press("Edit Push");

  await press("Delete label");

  expect(alert.mock.calls[0].slice(0, 2)).toEqual([
    "Delete Label",
    "Are you sure you want to delete this label?",
  ]);
  expect(mockDeleteLabel).not.toHaveBeenCalled();

  mockGetAllLabels.mockResolvedValue([PULL]);
  const confirm = alert.mock.calls[0][2]?.find(({ text }) => text === "Delete");
  await act(async () => confirm?.onPress?.());
  await pause();

  expect(mockDeleteLabel).toHaveBeenCalledWith("push");
  for (const queryKey of [["labels", "push"], ["labels"], ["labelAssignments"]]) {
    expect(invalidate).toHaveBeenCalledWith({ queryKey });
  }
  await isGone("Label name");
  expect(screen.queryByText("Push")).toBeNull();
  expect(screen.getByText("Pull")).toBeTruthy();
});

test("opens no form by itself without labels, and shows what to do", async () => {
  mockGetAllLabels.mockResolvedValue([]);
  await show({ addControl: "button", emptyState: <Text>No labels yet</Text> });

  expect(screen.getByText("No labels yet")).toBeTruthy();
  expect(screen.queryByText("New label")).toBeNull();

  await press("Add label");
  expect(screen.getByText("New label")).toBeTruthy();
  await waitFor(() => expect(screen.queryByText("No labels yet")).toBeNull());

  await press("Cancel");
  expect(screen.getByText("No labels yet")).toBeTruthy();
  await isGone("Label name");
});

test("does not say there are no labels when there are, or none could be read", async () => {
  const emptyState = <Text>No labels yet</Text>;
  await show({ emptyState });
  expect(screen.queryByText("No labels yet")).toBeNull();
  await screen.unmount();

  mockGetAllLabels.mockRejectedValue(new Error("unavailable"));
  await show({ emptyState });
  expect(mockHandleQueryError).toHaveBeenCalled();
  expect(screen.queryByText("No labels yet")).toBeNull();
});

test("starts with an open form without labels when asked to", async () => {
  mockGetAllLabels.mockResolvedValue([]);
  await show({ opensWhenEmpty: true });

  expect(screen.getByText("New label")).toBeTruthy();

  await press("Cancel");
  await isGone("Label name");
  expect(button("Add label")).toBeEnabled();
});

test("keeps what was typed without labels when the list then loads some", async () => {
  mockGetAllLabels.mockResolvedValue([]);
  const { client } = await show({ opensWhenEmpty: true });
  await type(nameField(), "Core");

  mockGetAllLabels.mockResolvedValue([PUSH]);
  await act(async () => client.invalidateQueries({ queryKey: ["labels"] }));
  await pause();

  expect(screen.getByText("Push")).toBeTruthy();
  expect(nameField().props.value).toBe("Core");
});

test("closes the form nobody used when the list then loads labels", async () => {
  mockGetAllLabels.mockResolvedValue([]);
  const { client } = await show({ opensWhenEmpty: true });

  mockGetAllLabels.mockResolvedValue([PUSH]);
  await act(async () => client.invalidateQueries({ queryKey: ["labels"] }));

  await isGone("Label name");
});

test.each([0, 3, 12])(
  "brings the form for a new label into view below %i labels",
  async (count) => {
    mockGetAllLabels.mockResolvedValue(
      Array.from({ length: count }, (_, index) => ({
        id: `label-${index}`,
        label: "L",
        description: `Label ${index}`,
      })),
    );
    const stop = jest.fn();
    const keepInView = jest.fn(() => stop);
    await show({ keepInView });

    await press("Add label");
    expect(keepInView).toHaveBeenCalledTimes(1);
    expect(keepInView).toHaveBeenCalledWith(expect.anything(), { now: true });
    // It stays the panel to show while the keyboard is open.
    expect(stop).not.toHaveBeenCalled();
  },
);

test("has no error left after a new label is cancelled or added", async () => {
  await show();
  const expectCleanForm = () => {
    expect(symbolField().props.value).toBe("");
    expect(nameField().props.value).toBe("");
    // Empty fields turn the button off, so there is nothing to complain about.
    expect(button("Add label")).toBeDisabled();
    expect(screen.queryByText(/empty|error/i)).toBeNull();
  };

  await press("Add label");
  await isGone("Edit label");
  expectCleanForm();
  await type(symbolField(), "c");
  await press("Cancel");
  await isGone("Label name");
  expect(screen.queryByText(/empty|error/i)).toBeNull();

  await press("Add label");
  expectCleanForm();
  await type(symbolField(), "c");
  await type(nameField(), "Core");
  await press("Add label");
  await isGone("Label name");
  expect(screen.queryByText(/empty|error/i)).toBeNull();
});

test("keeps an open editor in view until it closes", async () => {
  const stop = jest.fn();
  const keepInView = jest.fn(() => stop);
  await show({ keepInView });

  await press("Edit Push");
  expect(keepInView).toHaveBeenCalledTimes(1);
  expect(keepInView).toHaveBeenCalledWith(expect.anything(), { now: true });
  expect(stop).not.toHaveBeenCalled();

  await press("Cancel");
  expect(stop).toHaveBeenCalledTimes(1);
});

/** An answer that waits until the test gives it. */
function held(request: jest.Mock) {
  let resolve: () => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  request.mockReturnValueOnce(
    new Promise<void>((onResolve, onReject) => {
      resolve = onResolve;
      reject = onReject;
    }),
  );
  const settle = async (finish: () => void) => {
    await act(async () => finish());
    await pause();
  };
  return {
    succeed: () => settle(resolve),
    fail: () => settle(() => reject(new Error("offline"))),
  };
}

test("replaces no editor while it is being saved", async () => {
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  const save = held(mockEditLabel);
  await show({ onChoose: jest.fn() });
  await press("Edit Push");
  await type(nameField(), "Chest");

  await press("Save label");
  await pause();

  const others = ["Delete label", "Edit Pull", "Pull", "Add label"];
  for (const name of ["Save label", ...others]) {
    expect(button(name)).toBeDisabled();
  }
  expect(button("Cancel")).toBeEnabled();

  await save.fail();
  expect(nameField().props.value).toBe("Chest");
  for (const name of others) expect(button(name)).toBeEnabled();
});

/** Settles while the first editor still slides shut, or once it is gone. */
const SETTLES: [string, number][] = [
  ["right after", 0],
  ["long after", 400],
];

const elapse = (ms: number) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });

test.each(SETTLES)(
  "leaves another editor alone when a cancelled save ends %s",
  async (_name, delay) => {
    const save = held(mockEditLabel);
    await show();
    await press("Edit Push");
    await press("Save label");
    await pause();

    await press("Cancel");
    expect(button("Add label")).toBeEnabled();
    await press("Edit Pull");
    await type(nameField(), "Back");
    await elapse(delay);
    await save.succeed();

    expect(nameField().props.value).toBe("Back");
    expect(button("Save label")).toBeEnabled();
  },
);

test.each(SETTLES)(
  "leaves a second new label alone when a cancelled one is saved %s",
  async (_name, delay) => {
    const onAdded = jest.fn();
    const save = held(mockAddLabel);
    await show({ onAdded });
    await press("Add label");
    await waitFor(() => expect(screen.getAllByText("Add label")).toHaveLength(1));
    await type(symbolField(), "C");
    await type(nameField(), "Core");
    await press("Add label");
    await pause();

    await press("Cancel");
    await press("Add label");
    await type(nameField(), "Legs");
    await elapse(delay);
    await save.succeed();

    expect(screen.getByText("New label")).toBeTruthy();
    expect(nameField().props.value).toBe("Legs");
    expect(onAdded).not.toHaveBeenCalled();
  },
);

test("does not report a cancelled new label while another editor is open", async () => {
  const onAdded = jest.fn();
  const save = held(mockAddLabel);
  await show({ onAdded });
  await press("Add label");
  await waitFor(() => expect(screen.getAllByText("Add label")).toHaveLength(1));
  await type(symbolField(), "C");
  await type(nameField(), "Core");
  await press("Add label");
  await pause();

  await press("Cancel");
  await press("Edit Pull");
  await save.succeed();

  expect(onAdded).not.toHaveBeenCalled();
  expect(nameField().props.value).toBe("Pull");
});

test("frees the list when a delete is cancelled while it waits", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  const removal = held(mockDeleteLabel);
  await show();
  await press("Edit Push");
  await press("Delete label");
  const confirm = alert.mock.calls[0][2]?.find(({ text }) => text === "Delete");
  await act(async () => confirm?.onPress?.());
  await pause();
  expect(button("Edit Pull")).toBeDisabled();

  await press("Cancel");
  await press("Edit Pull");
  mockGetAllLabels.mockResolvedValue([PULL]);
  await removal.succeed();

  expect(nameField().props.value).toBe("Pull");
  expect(button("Save label")).toBeEnabled();
});

test("keeps the list off for a second save when a cancelled one ends", async () => {
  const first = held(mockEditLabel);
  const second = held(mockEditLabel);
  await show();
  await press("Edit Push");
  await press("Save label");
  await pause();
  await press("Cancel");
  await press("Edit Pull");
  await press("Save label");
  await pause();

  await first.succeed();
  expect(button("Edit Push")).toBeDisabled();

  await second.succeed();
  expect(button("Edit Push")).toBeEnabled();
});

test("offers only the add row when the labels cannot be read", async () => {
  mockGetAllLabels.mockRejectedValue(new Error("unavailable"));
  await show();

  expect(mockHandleQueryError).toHaveBeenCalled();
  expect(button("Add label")).toBeTruthy();
  expect(screen.queryByText("New label")).toBeNull();
});

test("puts its rows on the paper colour inside a card", async () => {
  await show({ onCard: true });

  expect(screen.getByTestId("label-card-push")).toHaveStyle({
    backgroundColor: Colors.light.background,
  });
});

test.each([
  ["rows", [PUSH, PULL]],
  ["the open form", []],
])("draws %s as blocks inside a loading page", async (_name, labels) => {
  mockGetAllLabels.mockResolvedValue(labels);
  await render(
    <SkeletonScope loading>
      <List opensWhenEmpty chosenId="push" onChoose={jest.fn()} />
    </SkeletonScope>,
    { wrapper: queryWrapper(createTestQueryClient()) },
  );
  await pause();
  const tree = screen.toJSON() as unknown as RenderedTree;

  expect(readableText(tree)).toEqual([]);
  expect(accentedElements(tree)).toEqual([]);
});
