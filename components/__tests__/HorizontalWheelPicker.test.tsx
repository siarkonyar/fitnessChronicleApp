/** The sideways wheel that picks a rep range. */
import HorizontalWheelPicker from "@/components/HorizontalWheelPicker";
import {
  accentedElements,
  readableText,
  type RenderedTree,
} from "@/components/ui/__tests__/skeletonTestUtils";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { REP_RANGE_OPTIONS } from "@/constants/RepRanges";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import { ScrollView } from "react-native";

const WIDTH = 300;
const onChange = jest.fn();

const wheel = (value: string, itemWidth?: number) => (
  <HorizontalWheelPicker
    items={REP_RANGE_OPTIONS}
    value={value}
    onChange={onChange}
    itemWidth={itemWidth}
    accessibilityLabel="Reps"
  />
);

async function renderWheel(value: string, itemWidth?: number) {
  await render(wheel(value, itemWidth));
  const picker = screen.getByRole("adjustable", { name: "Reps" });
  await fireEvent(picker, "layout", {
    nativeEvent: { layout: { width: WIDTH } },
  });
  return picker;
}

const scrollEvent = (name: string, x: number) =>
  fireEvent(screen.getByTestId("wheel-scroll"), name, {
    nativeEvent: { contentOffset: { x } },
  });

/** A swipe that ends at x, after the wheel has rolled on by itself. */
async function settleAt(x: number) {
  await scrollEvent("scrollBeginDrag", 0);
  await scrollEvent("scrollEndDrag", x - 20);
  await scrollEvent("momentumScrollBegin", x - 20);
  await scrollEvent("momentumScrollEnd", x);
}

beforeEach(() => {
  jest.useFakeTimers();
  onChange.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

test("shows the selected range larger and bolder than its neighbours", async () => {
  await renderWheel("9-10");

  const selected = screen.getByText("9–10");
  expect(selected.props.className).toContain("text-xl");
  expect(selected.props.className).toContain("font-bold");
  expect(selected).toHaveStyle({ color: Colors.light.text });
  expect(screen.getByText("7–8").props.className).toContain("text-base");
  expect(screen.getByText("7–8")).toHaveStyle({
    color: Colors.light.mutedText,
  });
});

test("fits five columns in its own width", async () => {
  await renderWheel("9-10");

  expect(screen.getAllByTestId("wheel-column")).toHaveLength(
    REP_RANGE_OPTIONS.length,
  );
  expect(screen.getAllByTestId("wheel-column")[0]).toHaveStyle({
    width: WIDTH / 5,
  });
});

test("takes another column width", async () => {
  await renderWheel("9-10", 80);

  expect(screen.getAllByTestId("wheel-column")[0]).toHaveStyle({ width: 80 });
});

test("has a larger look for reps without a weight", async () => {
  await render(
    <HorizontalWheelPicker
      items={REP_RANGE_OPTIONS}
      value="9-10"
      onChange={onChange}
      size="large"
      accessibilityLabel="Reps"
    />,
  );
  const picker = screen.getByRole("adjustable", { name: "Reps" });
  await fireEvent(picker, "layout", {
    nativeEvent: { layout: { width: 330 } },
  });

  expect(picker.props.className).toContain("h-[60px]");
  expect(screen.getByText("9–10").props.className).toContain("text-[26px]");
  expect(screen.getByText("7–8").props.className).toContain("text-sm");
  // One and a half of its neighbours, in the middle.
  expect(screen.getByTestId("wheel-selection")).toHaveStyle({
    width: 90,
    left: 120,
  });
});

test("reports the range it settles on", async () => {
  await renderWheel("9-10");

  await settleAt(6 * 60 + 4);

  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith("10-12");
});

test("ignores scrolling that the user did not start", async () => {
  await renderWheel("9-10");

  await scrollEvent("momentumScrollEnd", 2 * 60);

  expect(onChange).not.toHaveBeenCalled();
});

test("reports a swipe once, not the scroll that follows it", async () => {
  await renderWheel("9-10");

  await settleAt(6 * 60);
  await scrollEvent("momentumScrollEnd", 2 * 60);

  expect(onChange.mock.calls).toEqual([["10-12"]]);
});

test("settles after a drag that stops without rolling on", async () => {
  await renderWheel("9-10");

  await scrollEvent("scrollBeginDrag", 5 * 60);
  await scrollEvent("scrollEndDrag", 4 * 60);
  await act(async () => {
    jest.advanceTimersByTime(500);
  });

  expect(onChange.mock.calls).toEqual([["7-8"]]);
});

test("waits for the finger when the wheel is caught while rolling", async () => {
  await renderWheel("9-10");

  await scrollEvent("scrollBeginDrag", 5 * 60);
  await scrollEvent("scrollEndDrag", 4 * 60);
  await scrollEvent("scrollBeginDrag", 3 * 60);
  await scrollEvent("momentumScrollEnd", 3 * 60);
  await act(async () => {
    jest.advanceTimersByTime(500);
  });

  expect(onChange).not.toHaveBeenCalled();
});

test("does not scroll before it knows its width", async () => {
  const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo").mockClear();
  await render(wheel("9-10"));
  await act(async () => {
    jest.advanceTimersByTime(100);
  });
  expect(scrollTo).not.toHaveBeenCalled();

  await fireEvent(screen.getByRole("adjustable"), "layout", {
    nativeEvent: { layout: { width: WIDTH } },
  });
  await act(async () => {
    jest.advanceTimersByTime(100);
  });

  expect(scrollTo.mock.calls).toEqual([[{ x: 5 * 60, animated: false }]]);
});

test("picks a tapped range, also when the value is not on the wheel", async () => {
  await renderWheel("8");

  await fireEvent.press(screen.getByText("5–6"));

  expect(onChange.mock.calls).toEqual([["5-6"]]);
});

test("offers a screen reader one control, not a button per range", async () => {
  await renderWheel("9-10");

  for (const column of screen.getAllByTestId("wheel-column")) {
    expect(column.props.accessible).toBe(false);
    expect(column.props.importantForAccessibility).toBe("no");
  }
});

test("stays quiet when it settles where it was, and stops at the ends", async () => {
  await renderWheel("20+");

  await settleAt(9 * 60);
  await settleAt(5000);

  expect(onChange).not.toHaveBeenCalled();
});

test("underlines the selected column only when the value is on the wheel", async () => {
  const view = await render(wheel("9-10"));
  expect(screen.getByTestId("wheel-selection")).toHaveStyle({
    backgroundColor: Colors.light.highlight,
  });

  await view.rerender(wheel("8"));
  expect(screen.queryByTestId("wheel-selection")).toBeNull();
});

test("can be changed without swiping, for screen readers", async () => {
  const picker = await renderWheel("9-10");
  expect(picker.props.accessibilityValue).toEqual({ text: "9-10" });

  await fireEvent(picker, "accessibilityAction", {
    nativeEvent: { actionName: "increment" },
  });
  await fireEvent(picker, "accessibilityAction", {
    nativeEvent: { actionName: "decrement" },
  });

  expect(onChange.mock.calls).toEqual([["10-12"], ["7-8"]]);
});

test("is one plain block while loading", async () => {
  await render(<SkeletonScope loading>{wheel("9-10")}</SkeletonScope>);
  const tree = screen.toJSON() as unknown as RenderedTree;

  expect(readableText(tree)).toEqual([]);
  expect(accentedElements(tree)).toEqual([]);
});
