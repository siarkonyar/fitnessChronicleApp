/** The sheet that chooses a label: its head, its list and "Add label". */
import ChooseLabelSheet, {
  type ChooseLabelSheetProps,
} from "@/components/lists/ChooseLabelSheet";
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import React, { createRef } from "react";
import { Text } from "react-native";

const mockGetAllLabels = jest.fn();
const mockAddLabel = jest.fn();
jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: () => mockGetAllLabels(),
  addLabel: () => mockAddLabel(),
}));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleMutationError: jest.fn(),
    handleQueryError: jest.fn(),
  }),
}));
jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("@/components/ThemedBottomSheetModal", () =>
  jest.requireActual("@/components/ui/__tests__/sheetMock"),
);
/** The panel's height; the keyboard makes it smaller. */
let mockPanelHeight = 600;
const mockScrollTo = jest.fn();
jest.mock("@gorhom/bottom-sheet", () => {
  const { TextInput, View } = jest.requireActual("react-native");
  const { useImperativeHandle } = jest.requireActual("react");
  return {
    BottomSheetTextInput: TextInput,
    BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
    BottomSheetScrollView: ({
      ref,
      children,
      testID,
      onLayout,
    }: {
      ref?: React.Ref<unknown>;
      children: React.ReactNode;
      testID: string;
      onLayout?: () => void;
    }) => {
      const withHeight = (height: () => number) => ({
        measureInWindow: (answer: (...frame: number[]) => void) =>
          answer(0, 200, 390, height()),
      });
      useImperativeHandle(ref, () => ({
        ...withHeight(() => mockPanelHeight),
        getInnerViewRef: () => withHeight(() => 2000),
        scrollTo: mockScrollTo,
      }));
      return (
        <View testID={testID} onLayout={onLayout}>
          {children}
        </View>
      );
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

const labels = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `label-${index}`,
    label: "A",
    description: `Label ${index}`,
  }));

const pause = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

async function present(props: Partial<ChooseLabelSheetProps> = {}) {
  const ref = createRef<BottomSheetModal>();
  await render(
    <ChooseLabelSheet
      ref={ref}
      title="Choose label"
      icon={<Text>21</Text>}
      headRight={<Text>Rest day</Text>}
      onChoose={jest.fn()}
      {...props}
    />,
    { wrapper: queryWrapper(createTestQueryClient()) },
  );
  await act(async () => ref.current?.present());
  await pause();
  return ref;
}

/** Puts an open editor, 240 high, this far below the start of the list. */
const placeEditorAt = (top: number) => {
  const { measureInWindow } = jest.requireActual(
    "@react-native/jest-preset/jest/MockNativeMethods",
  ).default;
  measureInWindow.mockImplementation((answer: (...frame: number[]) => void) =>
    answer(0, 200 + top, 390, 240),
  );
};

const resizePanel = (height: number) => {
  mockPanelHeight = height;
  return fireEvent(screen.getByTestId("sheet-scroll"), "layout", {
    nativeEvent: { layout: { height } },
  });
};

const button = (name: string) => screen.getByRole("button", { name });
const footer = () => screen.queryByTestId("sheet-footer");

beforeEach(() => {
  mockGetAllLabels.mockResolvedValue(labels(3));
  mockAddLabel.mockResolvedValue(undefined);
  mockPanelHeight = 600;
});

afterEach(() => {
  jest.clearAllMocks();
});

test("loads the labels only once it is presented", async () => {
  await render(
    <ChooseLabelSheet title="Choose label" icon={null} onChoose={jest.fn()} />,
    { wrapper: queryWrapper(createTestQueryClient()) },
  );
  await pause();

  expect(mockGetAllLabels).not.toHaveBeenCalled();
});

test("shows the caller's title and icon, and hands over the choice", async () => {
  const onChoose = jest.fn();
  await present({ onChoose });

  expect(screen.getByRole("header", { name: "Choose label" })).toBeTruthy();
  expect(screen.getByText("21")).toBeTruthy();

  await fireEvent.press(button("Label 1"));
  expect(onChoose).toHaveBeenCalledWith(labels(3)[1]);
});

test("hides what is on the right of the head while an editor is open", async () => {
  await present();
  expect(screen.getByText("Rest day")).toBeTruthy();

  await fireEvent.press(button("Edit Label 0"));
  expect(screen.queryByText("Rest day")).toBeNull();

  await fireEvent.press(button("Cancel"));
  expect(screen.getByText("Rest day")).toBeTruthy();
});

test.each([
  [7, false],
  [8, true],
])("with %i labels, pins the add row: %s", async (count, isPinned) => {
  mockGetAllLabels.mockResolvedValue(labels(count));
  await present();

  expect(screen.getAllByText("Add label")).toHaveLength(1);
  expect(footer() !== null).toBe(isPinned);
});

test("swaps the pinned add row for the form, and scrolls to it", async () => {
  mockGetAllLabels.mockResolvedValue(labels(8));
  placeEditorAt(592);
  await present();

  await fireEvent.press(within(footer()!).getByText("Add label"));

  expect(footer()).toBeNull();
  expect(screen.getByText("New label")).toBeTruthy();
  await waitFor(() =>
    expect(mockScrollTo).toHaveBeenCalledWith({ y: 240, animated: true }),
  );
});

test("scrolls to the whole editor of a label, also above the keyboard", async () => {
  mockGetAllLabels.mockResolvedValue(labels(8));
  placeEditorAt(448);
  await present();
  await resizePanel(600);

  await fireEvent.press(button("Edit Label 6"));
  await waitFor(() =>
    expect(mockScrollTo).toHaveBeenCalledWith({ y: 96, animated: true }),
  );

  await resizePanel(300);
  await waitFor(() =>
    expect(mockScrollTo).toHaveBeenLastCalledWith({ y: 396, animated: true }),
  );
});

test("has the add row after the list, not over it, while a label is edited", async () => {
  mockGetAllLabels.mockResolvedValue(labels(8));
  await present();

  await fireEvent.press(button("Edit Label 6"));

  expect(footer()).toBeNull();
  expect(screen.getAllByText("Add label")).toHaveLength(1);
});

test("scrolls up to a label that was added", async () => {
  mockGetAllLabels.mockResolvedValue(labels(8));
  await present();
  await fireEvent.press(within(footer()!).getByText("Add label"));
  await fireEvent.changeText(
    screen.getByLabelText("Symbol, one letter or emoji"),
    "C",
  );
  await fireEvent.changeText(screen.getByLabelText("Label name"), "Core");

  await fireEvent.press(button("Add label"));

  await waitFor(() =>
    expect(mockScrollTo).toHaveBeenLastCalledWith({ y: 0, animated: true }),
  );
});

test("opens on the form without labels, ready to type", async () => {
  mockGetAllLabels.mockResolvedValue([]);
  await present();

  expect(
    screen.getByLabelText("Symbol, one letter or emoji").props.autoFocus,
  ).toBe(true);
  expect(footer()).toBeNull();
  expect(screen.queryByText("Rest day")).toBeNull();
});

test("opens the next time without the editor that was left open", async () => {
  const ref = await present();
  await fireEvent.press(button("Edit Label 0"));

  await act(async () => ref.current?.dismiss());
  await act(async () => ref.current?.present());
  await pause();

  expect(screen.queryByText("Edit label")).toBeNull();
  expect(screen.getByText("Rest day")).toBeTruthy();
});
