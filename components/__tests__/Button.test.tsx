/** The primary and secondary button looks, and the unchanged danger one. */
import { Button } from "@/components/Button";
import { Colors } from "@/constants/Colors";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

const button = () => screen.getByTestId("button");
const label = () => screen.getByText("Go");

test("draws the primary look: tall, fully round, white on orange", async () => {
  await render(<Button testID="button" type="primary">Go</Button>);

  expect(button().props.className).toEqual(expect.stringContaining("min-h-[56px] rounded-[28px] py-[8px]"));
  expect(button()).toHaveStyle({ backgroundColor: Colors.light.highlight });
  expect(button()).not.toHaveStyle({ shadowOpacity: 0.12 });
  expect(label().props.className).toEqual(expect.stringContaining("text-[18px]"));
  expect(label().props.className).toEqual(expect.stringContaining("font-bold"));
  expect(label()).toHaveStyle({ color: Colors.light.cardBackground });
});

test("draws the secondary look by default: orange on the faded orange", async () => {
  await render(<Button testID="button">Go</Button>);

  expect(button().props.className).toEqual(expect.stringContaining("min-h-[48px] rounded-[22px] py-[8px]"));
  expect(button()).toHaveStyle({ backgroundColor: Colors.light.separator });
  expect(label().props.className).toEqual(expect.stringContaining("text-base font-semibold"));
  expect(label()).toHaveStyle({ color: Colors.light.highlight });
});

test.each(["primary", "default"] as const)("%s turns faint and muted when off", async (type) => {
  const onPress = jest.fn();
  await render(
    <Button testID="button" type={type} disabled onPress={onPress}>Go</Button>,
  );

  await fireEvent.press(label());

  expect(onPress).not.toHaveBeenCalled();
  expect(button()).toHaveStyle({ backgroundColor: `${Colors.light.text}0F` });
  expect(button()).not.toHaveStyle({ opacity: 0.5 });
  expect(label()).toHaveStyle({ color: Colors.light.mutedText });
});

test("keeps the danger look", async () => {
  await render(<Button testID="button" type="danger" disabled>Go</Button>);

  expect(button()).toHaveStyle({
    backgroundColor: Colors.light.danger,
    shadowOpacity: 0.12,
    opacity: 0.5,
  });
  expect(button().props.className).toEqual(
    expect.stringContaining("min-h-[48px] rounded-[18px] border py-[12px]"),
  );
  expect(label()).toHaveStyle({ color: Colors.light.cardBackground });
});

test("lets a caller make it smaller and add classes", async () => {
  await render(
    <Button testID="button" type="primary" className="mb-12" style={{ minHeight: 36 }}>
      Go
    </Button>,
  );

  expect(button()).toHaveStyle({ minHeight: 36 });
  expect(button().props.className).toEqual(expect.stringContaining("mb-12"));
  expect(button().props.className).toEqual(expect.stringContaining("min-h-[56px]"));
});
