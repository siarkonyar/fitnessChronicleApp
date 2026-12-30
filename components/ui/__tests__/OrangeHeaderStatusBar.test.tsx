/** Light status bar icons, only while a screen with an orange header is in front. */
import { OrangeHeaderStatusBar } from "@/components/ui/OrangeHeaderStatusBar";
import { render } from "@testing-library/react-native";
import React from "react";

const mockStatusBar = jest.fn();
let mockIsFocused = true;

jest.mock("expo-router", () => ({ useIsFocused: () => mockIsFocused }));
jest.mock("expo-status-bar", () => ({
  StatusBar: (props: object) => {
    mockStatusBar(props);
    return null;
  },
}));

beforeEach(() => mockStatusBar.mockClear());

test("asks for light icons while its screen is in front", async () => {
  mockIsFocused = true;
  await render(<OrangeHeaderStatusBar />);

  expect(mockStatusBar).toHaveBeenCalledWith({ style: "light" });
});

test("leaves the icons to the page above it", async () => {
  mockIsFocused = false;
  await render(<OrangeHeaderStatusBar />);

  expect(mockStatusBar).not.toHaveBeenCalled();
});
