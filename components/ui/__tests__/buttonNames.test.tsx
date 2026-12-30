/** Buttons with more than their text are still read out as only that text. */
import { TintedButton } from "@/components/TintedButton";
import { AddRow } from "@/components/ui/AddRow";
import { render, screen } from "@testing-library/react-native";
import React from "react";

jest.mock("@react-native-masked-view/masked-view", () => () => null);
jest.mock("expo-linear-gradient", () => ({ LinearGradient: () => null }));
jest.mock("@expo/vector-icons", () => {
  const { Text } = jest.requireActual("react-native");
  // An icon is a letter of an icon font.
  return { Feather: () => <Text>\uF0FE</Text>, FontAwesome6: () => null };
});
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const nameOf = () => screen.getByRole("button").props.accessibilityLabel;

test("a row that adds something is not read with its plus", async () => {
  await render(<AddRow label="Add set" onPress={jest.fn()} />);

  expect(nameOf()).toBe("Add set");
});

test("a button that measures its text is read once", async () => {
  await render(
    <TintedButton accessibilityRole="button" fixedWidth>
      Choose Program
    </TintedButton>,
  );

  expect(nameOf()).toBe("Choose Program");
});
