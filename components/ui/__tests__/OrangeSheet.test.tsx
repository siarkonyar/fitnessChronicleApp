/** The sheet with an orange head, a scrolling panel and a pinned footer. */
import { OrangeSheet, type OrangeSheetProps } from "@/components/ui/OrangeSheet";
import { SHEET_MAX_HEIGHT_RATIO } from "@/constants/BottomSheetTheme";
import { Colors } from "@/constants/Colors";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React, { createRef, useEffect } from "react";
import { Dimensions, Text } from "react-native";

const mockSheetProps = jest.fn();
// Draws the head, the content and the footer where the real sheet does.
jest.mock("@/components/ThemedBottomSheetModal", () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual("react");
  return forwardRef(function MockSheet(
    props: Record<string, never>,
    ref: React.Ref<unknown>,
  ) {
    const { handleComponent, children, footerComponent } = props;
    const Handle = handleComponent as React.ComponentType;
    const Footer = footerComponent as React.ComponentType;
    mockSheetProps(props);
    useImperativeHandle(ref, () => ({ present: () => "presented" }));
    return (
      <>
        <Handle />
        {children}
        <Footer />
      </>
    );
  });
});
jest.mock("@gorhom/bottom-sheet", () => ({
  ...jest.requireActual("@gorhom/bottom-sheet/mock"),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));
let mockBottomInset = 34;
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 59, bottom: mockBottomInset, left: 0, right: 0 }),
}));

const sheet = (props: Partial<OrangeSheetProps> = {}) => (
  <OrangeSheet title="Monday’s label" {...props}>
    <Text>Push</Text>
  </OrangeSheet>
);

const layout = (height: number) => ({ nativeEvent: { layout: { height } } });
const contentPadding = () =>
  screen.getByTestId("sheet-scroll").props.contentContainerStyle.paddingBottom;

beforeEach(() => {
  mockBottomInset = 34;
  mockSheetProps.mockClear();
});

test("draws the head on orange, with its title and slots", async () => {
  await render(sheet({ icon: <Text>21</Text>, headRight: <Text>Remove</Text> }));

  expect(screen.getByRole("header", { name: "Monday’s label" })).toHaveStyle({
    color: Colors.light.cardBackground,
  });
  expect(screen.getByText("21")).toBeTruthy();
  expect(screen.getByText("Remove")).toBeTruthy();
  expect(mockSheetProps.mock.lastCall[0].backgroundStyle).toMatchObject({
    backgroundColor: Colors.light.highlight,
    borderTopLeftRadius: 32,
  });
});

test("updates the head in place, without mounting it again", async () => {
  const onMount = jest.fn();
  function Pill({ label }: { label: string }) {
    useEffect(() => {
      onMount();
    }, []);
    return <Text>{label}</Text>;
  }
  const { rerender } = await render(sheet({ headRight: <Pill label="Edit" /> }));

  await rerender(sheet({ title: "Labels", headRight: <Pill label="Done" /> }));

  expect(screen.getByText("Labels")).toBeTruthy();
  expect(screen.getByText("Done")).toBeTruthy();
  expect(onMount).toHaveBeenCalledTimes(1);
});

test("ends the panel above the home indicator", async () => {
  await render(sheet());

  expect(contentPadding()).toBe(34);
});

test("leaves some room below on a phone without a home indicator", async () => {
  mockBottomInset = 0;
  await render(sheet());

  expect(contentPadding()).toBe(16);
});

test("keeps the last row clear of a pinned footer", async () => {
  const { rerender } = await render(sheet({ footer: <Text>Add label</Text> }));

  await fireEvent(screen.getByTestId("sheet-footer"), "layout", layout(107));
  expect(contentPadding()).toBe(107);

  await rerender(sheet());
  expect(screen.queryByText("Add label")).toBeNull();
  expect(contentPadding()).toBe(34);
});

test("rules off the footer only while the content scrolls", async () => {
  const headHeight = 96;
  const roomForContent =
    Dimensions.get("window").height * SHEET_MAX_HEIGHT_RATIO - headHeight;
  await render(sheet({ footer: <Text>Add label</Text> }));
  const resize = (height: number) =>
    fireEvent(screen.getByTestId("sheet-scroll"), "contentSizeChange", 390, height);
  await fireEvent(screen.getByTestId("sheet-head"), "layout", layout(headHeight));

  await resize(roomForContent - 5);
  expect(screen.getByTestId("sheet-footer")).toHaveStyle({
    borderTopColor: Colors.light.transparent,
  });

  await resize(roomForContent + 5);
  expect(screen.getByTestId("sheet-footer")).toHaveStyle({
    borderTopColor: `${Colors.light.text}1A`,
  });
});

test("passes the sheet's own props and ref on", async () => {
  const ref = createRef<BottomSheetModal>();
  const onDismiss = jest.fn();
  await render(sheet({ ref, onDismiss, stackBehavior: "push" }));

  expect(ref.current?.present()).toBe("presented");
  expect(mockSheetProps.mock.lastCall[0]).toMatchObject({
    onDismiss,
    stackBehavior: "push",
    keyboardBehavior: "interactive",
    keyboardBlurBehavior: "restore",
    // With "adjustResize" Android's keyboard covers the sheet.
    android_keyboardInputMode: "adjustPan",
  });
});
