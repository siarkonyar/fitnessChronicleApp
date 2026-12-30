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
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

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

const settleAt = (x: number) =>
  fireEvent(
    screen.getByTestId("wheel-scroll", { includeHiddenElements: true }),
    "momentumScrollEnd",
    { nativeEvent: { contentOffset: { x } } },
  );

beforeEach(() => onChange.mockClear());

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
