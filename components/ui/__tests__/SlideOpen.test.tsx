/** The panel that slides open and shut in place. */
import { SLIDE_MS, SlideOpen } from "@/components/ui/SlideOpen";
import { act, render, screen } from "@testing-library/react-native";
import React from "react";
import { Text } from "react-native";
import { withTiming } from "react-native-reanimated";

jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);

const HIDDEN = { includeHiddenElements: true };

const panel = (open: boolean, appear = false) => (
  <SlideOpen open={open} appear={appear} testID="panel">
    <Text>Reps</Text>
  </SlideOpen>
);

const settle = () =>
  act(async () => {
    jest.advanceTimersByTime(SLIDE_MS * 2);
  });

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(withTiming).mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

test("does not render a closed panel's children", async () => {
  await render(panel(false));

  expect(screen.queryByText("Reps", HIDDEN)).toBeNull();
  expect(screen.getByTestId("panel", HIDDEN)).toHaveStyle({ height: 0 });
});

test("takes its content's own height while open, whatever its size", async () => {
  await render(panel(true));

  expect(screen.getByText("Reps")).toBeTruthy();
  expect(screen.getByTestId("panel")).toHaveStyle({ height: "auto" });
});

// Under "hidden", Yoga gives the content of a closed panel no height, and the
// panel then opens in one jump at the end.
test("lets the content of a closed panel have its height", async () => {
  await render(panel(false));

  expect(screen.getByTestId("panel", HIDDEN)).toHaveStyle({
    overflow: "scroll",
  });
});

test("opens over 220 ms", async () => {
  const { rerender } = await render(panel(false));

  await rerender(panel(true));

  expect(withTiming).toHaveBeenLastCalledWith(
    1,
    expect.objectContaining({ duration: 220 }),
  );
  expect(screen.getByTestId("panel")).toHaveStyle({ height: "auto" });
});

test("keeps the children out of reach while closing, then removes them", async () => {
  const { rerender } = await render(panel(true));

  await rerender(panel(false));

  expect(screen.queryByText("Reps")).toBeNull();
  expect(screen.getByText("Reps", HIDDEN)).toBeTruthy();
  expect(screen.getByTestId("panel", HIDDEN).props).toMatchObject({
    pointerEvents: "none",
    accessibilityElementsHidden: true,
    importantForAccessibility: "no-hide-descendants",
  });

  await settle();

  expect(screen.queryByText("Reps", HIDDEN)).toBeNull();
});

test("says when it has closed", async () => {
  const onClosed = jest.fn();
  const slide = (open: boolean) => (
    <SlideOpen open={open} onClosed={onClosed}>
      <Text>Reps</Text>
    </SlideOpen>
  );
  const { rerender } = await render(slide(true));

  await rerender(slide(false));
  expect(onClosed).not.toHaveBeenCalled();
  await settle();

  expect(onClosed).toHaveBeenCalledTimes(1);
});

test("keeps the children when it opens again before it has closed", async () => {
  const { rerender } = await render(panel(true));

  await rerender(panel(false));
  await rerender(panel(true));
  await settle();

  expect(screen.getByText("Reps")).toBeTruthy();
});

test("starts shut when a new panel should slide in", async () => {
  await render(panel(true, true));
  const [[target]] = jest.mocked(withTiming).mock.calls;

  expect(target).toBe(1);
  expect(screen.getByText("Reps")).toBeTruthy();
});

