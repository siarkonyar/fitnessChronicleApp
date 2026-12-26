import ShareWorkoutButton from "@/components/ShareWorkoutButton";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { useCountAsOpenSheet } from "@/lib/openSheets";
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
const scrollRef = {
  current: measuredAt(() => 100, 600) as unknown as ScrollViewInstance,
};

const BUBBLE = "Sharing your workout?";
const onPress = jest.fn();
const button = <ShareWorkoutButton onPress={onPress} scrollRef={scrollRef} />;

const takeScreenshot = () =>
  act(async () => mockScreenshotListeners.forEach((listener) => listener()));

function OpenSheet() {
  useCountAsOpenSheet();
  return null;
}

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
  await render(button);
  expect(screen.queryByText(BUBBLE)).toBeNull();

  await takeScreenshot();
  expect(screen.getByText(BUBBLE)).toBeTruthy();

  await act(async () => jest.advanceTimersByTime(8000));
  expect(screen.queryByText(BUBBLE)).toBeNull();
});

test("stays the full time after the latest screenshot", async () => {
  await render(button);
  await takeScreenshot();
  await act(async () => jest.advanceTimersByTime(7000));
  await takeScreenshot();
  await act(async () => jest.advanceTimersByTime(7000));
  expect(screen.getByText(BUBBLE)).toBeTruthy();
});

test("does not come back after its tab was hidden", async () => {
  const view = await render(<Activity mode="visible">{button}</Activity>);
  await takeScreenshot();
  expect(screen.getByText(BUBBLE)).toBeTruthy();

  await view.rerender(<Activity mode="hidden">{button}</Activity>);
  await view.rerender(<Activity mode="visible">{button}</Activity>);

  expect(screen.queryByText(BUBBLE)).toBeNull();
});

test("opens sharing and closes when the bubble is tapped", async () => {
  await render(button);
  await takeScreenshot();

  await fireEvent.press(screen.getByText(BUBBLE));

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(BUBBLE)).toBeNull();
});

test("stays away when the button is scrolled off the screen", async () => {
  mockButtonTop = 900;
  await render(button);
  await takeScreenshot();
  expect(screen.queryByText(BUBBLE)).toBeNull();
});

test("stays away when another screen is in front", async () => {
  mockIsFocused = false;
  await render(button);
  await takeScreenshot();
  expect(screen.queryByText(BUBBLE)).toBeNull();
});

test("stays away while a sheet covers the page", async () => {
  await render(
    <>
      {button}
      <OpenSheet />
    </>,
  );
  await takeScreenshot();
  expect(screen.queryByText(BUBBLE)).toBeNull();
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
