/** The sheet header's close button and the developer preview's way out. */
import { ClosePreviewButton } from "@/components/dev/ClosePreviewButton";
import SheetHeader from "@/components/ui/SheetHeader";
import { Colors } from "@/constants/Colors";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

const mockBack = jest.fn();
jest.mock("expo-router", () => ({ router: { back: () => mockBack() } }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@expo/vector-icons", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  const MockIcon = ({ name, color }: { name: string; color: string }) => (
    <MockText style={{ color }}>{`icon:${name}`}</MockText>
  );
  return { Feather: MockIcon, FontAwesome6: MockIcon };
});
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

test("closes a sheet with the cancel button", async () => {
  const onClose = jest.fn();
  await render(<SheetHeader icon="tag" title="Title" subtitle="Subtitle" onClose={onClose} />);

  await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));

  expect(onClose).toHaveBeenCalledTimes(1);
});

test("leaves a previewed screen", async () => {
  await render(<ClosePreviewButton />);

  // Orange shows on the sign-in photo as well as on plain pages.
  expect(screen.getByText("icon:x")).toHaveStyle({ color: Colors.light.highlight });
  await fireEvent.press(screen.getByRole("button", { name: "Close preview" }));

  expect(mockBack).toHaveBeenCalledTimes(1);
});
