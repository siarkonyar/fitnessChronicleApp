/** The plain icon button that replaces the filled circle for edit, delete, cancel, save and copy. */
import { IconButton, type IconButtonIcon } from "@/components/ui/IconButton";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

// Every icon renders its glyph name in the colour and size it was given.
jest.mock("@expo/vector-icons", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  const MockIcon = ({ name, color, size }: { name: string; color: string; size: number }) => (
    <MockText style={{ color, fontSize: size }}>{`icon:${name}`}</MockText>
  );
  return { Feather: MockIcon, FontAwesome6: MockIcon };
});
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const CASES: [IconButtonIcon, string, string, number, string][] = [
  ["edit", "Edit", "icon:edit-2", 18, Colors.light.mutedText],
  ["delete", "Delete", "icon:trash-2", 18, Colors.light.mutedText],
  ["cancel", "Cancel", "icon:x", 20, Colors.light.mutedText],
  ["save", "Save", "icon:check", 20, Colors.light.highlight],
  ["copy", "Copy", "icon:copy", 18, Colors.light.mutedText],
];

test.each(CASES)("draws %s with its label, glyph, size and colour", async (icon, label, glyph, size, color) => {
  await render(<IconButton icon={icon} />);

  expect(screen.getByRole("button", { name: label })).toBeTruthy();
  expect(screen.getByText(glyph)).toHaveStyle({ fontSize: size, color });
});

test("takes another label and colour", async () => {
  await render(
    <IconButton icon="save" accessibilityLabel="Save name" color={Colors.light.cardBackground} />,
  );

  expect(screen.getByRole("button", { name: "Save name" })).toBeTruthy();
  expect(screen.getByText("icon:check")).toHaveStyle({ color: Colors.light.cardBackground });
});

test("takes another size", async () => {
  await render(<IconButton icon="delete" size={20} />);

  expect(screen.getByText("icon:trash-2")).toHaveStyle({ fontSize: 20 });
});

test("has a 44 point touch area and passes presses on", async () => {
  const onPress = jest.fn();
  await render(<IconButton icon="edit" onPress={onPress} className="-mr-[13px]" />);
  const button = screen.getByRole("button", { name: "Edit" });

  await fireEvent.press(button);

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(button.props.className).toEqual(expect.stringContaining("w-[44px] h-[44px]"));
  expect(button.props.className).toEqual(expect.stringContaining("-mr-[13px]"));
});

test("ignores presses when disabled", async () => {
  const onPress = jest.fn();
  await render(<IconButton icon="delete" disabled onPress={onPress} />);

  await fireEvent.press(screen.getByRole("button", { name: "Delete" }));

  expect(onPress).not.toHaveBeenCalled();
});

test("is a still block inside a loading skeleton", async () => {
  const onPress = jest.fn();
  await render(
    <SkeletonScope loading>
      <IconButton icon="edit" onPress={onPress} />
    </SkeletonScope>,
  );
  const glyph = screen.getByText("icon:edit-2", { includeHiddenElements: true });

  await fireEvent.press(glyph);

  expect(onPress).not.toHaveBeenCalled();
  expect(glyph).toHaveStyle({ color: "transparent" });
});
