/** The white button on an orange head, which can also be a switch. */
import { HeadPill } from "@/components/ui/HeadPill";
import { Colors } from "@/constants/Colors";
import { render, screen } from "@testing-library/react-native";
import React from "react";

jest.mock("@expo/vector-icons", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  const MockIcon = ({ name, color }: { name: string; color: string }) => (
    <MockText style={{ color }}>{`icon:${name}`}</MockText>
  );
  return { Feather: MockIcon, FontAwesome6: MockIcon };
});
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const pill = () => screen.getByRole("button", { name: "Rest day" });

test("shows a check while it is chosen", async () => {
  await render(<HeadPill isChecked>Rest day</HeadPill>);

  expect(screen.getByText("icon:check")).toHaveStyle({
    color: Colors.light.highlight,
  });
  expect(pill().props.accessibilityState).toMatchObject({ selected: true });
});

test("has no check while it is not chosen, and says so", async () => {
  await render(<HeadPill isChecked={false}>Rest day</HeadPill>);

  expect(screen.queryByText("icon:check")).toBeNull();
  expect(pill().props.accessibilityState).toMatchObject({ selected: false });
});

test("says nothing about being chosen when it is a plain button", async () => {
  await render(<HeadPill>Rest day</HeadPill>);

  expect(pill().props.accessibilityState?.selected).toBeUndefined();
});
