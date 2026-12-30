import ShareWorkoutButton from "@/components/ShareWorkoutButton";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { createDragSignal } from "@/hooks/useDragSignal";
import { coverPage } from "@/lib/pageCover";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import React, { Activity } from "react";
import type { ScrollViewInstance } from "react-native";

const mockScreenshotListeners = new Set<() => void>();
let mockIsFocused = true;
let mockButtonTop = 300;

jest.mock("expo-screen-capture", () => ({
  addScreenshotListener: (listener: () => void) => {
    mockScreenshotListeners.add(listener);
    return { remove: () => mockScreenshotListeners.delete(listener) };
  },
}));
jest.mock("expo-router", () => {
  const navigation = { isFocused: () => mockIsFocused };
  return { useNavigation: () => navigation };
});
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("react-native-reanimated", () => {
  const { View } = jest.requireActual("react-native");
  const fade = { duration: () => undefined };
  return { __esModule: true, default: { View }, FadeIn: fade, FadeOut: fade };
});

/** The methods of every view the preset renders. */
const { default: mockViewMethods } = jest.requireActual<{
  default: { measureInWindow: jest.Mock };
}>("@react-native/jest-preset/jest/MockNativeMethods");

type Measure = (x: number, y: number, width: number, height: number) => void;
const measuredAt = (top: () => number, height: number) => ({
  measureInWindow: (done: Measure) => done(0, top(), 40, height),
});
const dragSignal = createDragSignal();
const scrollRef = {
  current: measuredAt(() => 100, 600) as unknown as ScrollViewInstance,
};

const BUBBLE = "Sharing your workout?";
const onPress = jest.fn();
const HEADER_HEIGHT = 120;
const button = (
  <ShareWorkoutButton
    onPress={onPress}
    scrollRef={scrollRef}
    dragSignal={dragSignal}
    coveredTop={HEADER_HEIGHT}
  />
);
const hidden = { includeHiddenElements: true };
const bubble = () => screen.queryByText(BUBBLE, hidden);
const wait = (ms: number) =>
  act(async () => jest.advanceTimersByTime(ms));

const takeScreenshot = () =>
  act(async () => mockScreenshotListeners.forEach((listener) => listener()));

/** Renders the page and gives it time to settle. */
const openPage = async () => {
  const view = await render(button);
  await wait(1000);
  return view;
};

beforeEach(() => {
  jest.useFakeTimers();
  mockIsFocused = true;
  mockButtonTop = 300;
  onPress.mockClear();
  // The preset's views never answer when they are measured.
  mockViewMethods.measureInWindow.mockImplementation(
    measuredAt(() => mockButtonTop, 36).measureInWindow,
  );
});

afterEach(() => {
  jest.useRealTimers();
});

test("shows the bubble after a screenshot and hides it by itself", async () => {
  await openPage();
  expect(bubble()).toBeNull();

  await takeScreenshot();
  expect(bubble()).toBeTruthy();

  await wait(8000);
  expect(bubble()).toBeNull();
});

test("stays the full time after the latest screenshot", async () => {
  await openPage();
  await takeScreenshot();
  await wait(7000);
  await takeScreenshot();
  await wait(7000);
  expect(bubble()).toBeTruthy();
});

test("does not come back after its tab was hidden", async () => {
  const view = await render(<Activity mode="visible">{button}</Activity>);
  await wait(1000);
  await takeScreenshot();
  expect(bubble()).toBeTruthy();

  await view.rerender(<Activity mode="hidden">{button}</Activity>);
  await view.rerender(<Activity mode="visible">{button}</Activity>);

  expect(bubble()).toBeNull();
});

test("opens sharing and closes when the bubble is tapped", async () => {
  await openPage();
  await takeScreenshot();

  await fireEvent(bubble()!, "layout", {
    nativeEvent: { layout: { height: 68 } },
  });
  await fireEvent.press(bubble()!);

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(bubble()).toBeNull();
});

test("stays away when the button is scrolled off the screen", async () => {
  mockButtonTop = 900;
  await openPage();
  await takeScreenshot();
  expect(bubble()).toBeNull();
});

test("stays away when the button is behind the page's header", async () => {
  mockButtonTop = 100 + HEADER_HEIGHT - 1;
  await openPage();
  await takeScreenshot();
  expect(bubble()).toBeNull();
});

test("does not put the bubble behind the page's header", async () => {
  // 130 up to the top of the page, but only 10 up to the header.
  mockButtonTop = 100 + HEADER_HEIGHT + 10;
  await openPage();
  await takeScreenshot();
  await fireEvent(bubble()!, "layout", {
    nativeEvent: { layout: { height: 68 } },
  });

  const placed = screen.root!.queryAll((element) =>
    String(element.props.className ?? "").includes("top-full"),
  );
  expect(placed).toHaveLength(1);
});

test("stays away when another screen is in front", async () => {
  mockIsFocused = false;
  await openPage();
  await takeScreenshot();
  expect(bubble()).toBeNull();
});

test("stays away while a sheet or dialog covers the page", async () => {
  await openPage();
  const uncover = coverPage();
  await takeScreenshot();
  expect(bubble()).toBeNull();

  uncover();
  await takeScreenshot();
  expect(bubble()).toBeTruthy();
});

test("does not listen while the page is loading or after it closes", async () => {
  const loading = await render(<SkeletonScope loading>{button}</SkeletonScope>);
  expect(mockScreenshotListeners.size).toBe(0);
  await loading.unmount();

  const view = await render(button);
  expect(mockScreenshotListeners.size).toBe(1);
  await view.unmount();
  expect(mockScreenshotListeners.size).toBe(0);
});

test("ignores a screenshot that may show the previous page", async () => {
  await render(button);
  await wait(500);
  await takeScreenshot();
  expect(bubble()).toBeNull();
});

test("leaves when the page is scrolled", async () => {
  await openPage();
  await takeScreenshot();
  expect(bubble()).toBeTruthy();

  await act(async () => dragSignal.emit());
  expect(bubble()).toBeNull();
});
