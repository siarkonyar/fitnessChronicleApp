/** The unit switch in an iOS build that has the system's segmented control. */
import UnitToggle from "@/components/exercise/UnitToggle";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

jest.mock("expo", () => ({ requireOptionalNativeModule: () => ({}) }));
jest.mock("@expo/ui/community/segmented-control", () => {
  const { View } = jest.requireActual("react-native");
  return {
    SegmentedControl: (props: object) => <View testID="segments" {...props} />,
  };
});

const choose = (index: number) =>
  fireEvent(screen.getByTestId("segments"), "change", {
    nativeEvent: { selectedSegmentIndex: index, value: "" },
  });

test("uses the system's control, and reports only another unit", async () => {
  const onChange = jest.fn();
  await render(<UnitToggle value="kg" onChange={onChange} />);

  expect(screen.getByTestId("segments").props).toMatchObject({
    values: ["Kg", "Lbs"],
    selectedIndex: 0,
  });

  await choose(0);
  expect(onChange).not.toHaveBeenCalled();
  await choose(1);
  expect(onChange).toHaveBeenCalledWith("lbs");
});

test("is the pill's block while loading", async () => {
  await render(
    <SkeletonScope loading>
      <UnitToggle value="kg" onChange={jest.fn()} />
    </SkeletonScope>,
  );

  expect(screen.queryByTestId("segments")).toBeNull();
  expect(screen.getByText("Kg", { includeHiddenElements: true })).toBeTruthy();
});
