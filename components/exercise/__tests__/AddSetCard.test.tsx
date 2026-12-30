/** The set card's copy and remove buttons. */
import { AddSetCard } from "@/components/exercise/AddSetCard";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

jest.mock("@/components/ThemedBottomSheetModal", () =>
  jest.requireActual("react").forwardRef(() => null),
);
jest.mock("@/components/HorizontalWheelPicker", () => {
  const { View } = jest.requireActual("react-native");
  return function MockWheel({ accessibilityLabel }: { accessibilityLabel: string }) {
    return <View accessibilityLabel={accessibilityLabel} />;
  };
});
jest.mock("@gorhom/bottom-sheet", () => ({ BottomSheetView: () => null }));
jest.mock("react-native-reanimated", () => {
  const { View } = jest.requireActual("react-native");
  return { __esModule: true, default: { View }, SlideOutRight: { duration: () => undefined } };
});
jest.mock("@expo/vector-icons", () => ({ Feather: () => null, FontAwesome6: () => null }));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

test("copies and removes its set", async () => {
  const onCopy = jest.fn();
  const onRemove = jest.fn();
  await render(
    <AddSetCard
      id={7}
      index={0}
      reps="8"
      value="50"
      setType="normal"
      measurement="kg"
      repType="fixed"
      onRepsChange={jest.fn()}
      onValueChange={jest.fn()}
      onSetTypeChange={jest.fn()}
      onRemove={onRemove}
      onCopy={onCopy}
    />,
  );

  await fireEvent.press(screen.getByRole("button", { name: "Copy set" }));
  await fireEvent.press(screen.getByRole("button", { name: "Remove set" }));

  expect(onCopy).toHaveBeenCalledWith(7);
  expect(onRemove).toHaveBeenCalledWith(7);
});

test("names the rep range wheel", async () => {
  await render(
    <AddSetCard
      id={7}
      index={0}
      reps="7-8"
      value="50"
      setType="normal"
      measurement="kg"
      repType="range"
      onRepsChange={jest.fn()}
      onValueChange={jest.fn()}
      onSetTypeChange={jest.fn()}
      onRemove={jest.fn()}
      onCopy={jest.fn()}
    />,
  );

  expect(screen.getByLabelText("Reps")).toBeTruthy();
});
