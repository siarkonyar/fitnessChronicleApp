/** The glass header of the tabs, and the page that scrolls behind it. */
import { GlassPage } from "@/components/ui/GlassPage";
import { GlassTitle } from "@/components/ui/GlassHeader";
import { Colors } from "@/constants/Colors";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import { Platform, StyleSheet, Text } from "react-native";

const mockBlurView = jest.fn();
let mockTheme: "light" | "dark" = "light";

jest.mock("expo-blur", () => {
  const { View } = jest.requireActual("react-native");
  return {
    BlurTargetView: View,
    BlurView: (props: object) => {
      mockBlurView(props);
      return null;
    },
  };
});
jest.mock("@/hooks/useColorScheme", () => ({ useColorScheme: () => mockTheme }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 47, bottom: 83, left: 0, right: 0 }),
}));

const onHeightChange = jest.fn();
const show = () =>
  render(
    <GlassPage
      header={<GlassTitle>Calendar</GlassTitle>}
      onHeaderHeight={onHeightChange}
    >
      <Text>content</Text>
    </GlassPage>,
  );

const onAndroid = (version: number) => {
  jest.replaceProperty(Platform, "OS", "android");
  jest.spyOn(Platform, "Version", "get").mockReturnValue(version);
};
const styleOf = (testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style);

beforeEach(() => {
  mockTheme = "light";
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test.each([
  ["light", "8F"],
  ["dark", "94"],
] as const)("is half-transparent background over a blur in %s", async (theme, alpha) => {
  mockTheme = theme;
  await show();

  expect(styleOf("glass-fill").backgroundColor).toBe(
    `${Colors[theme].background}${alpha}`,
  );
  expect(mockBlurView).toHaveBeenCalled();
});

test("blurs the page's content on Android 12 and newer", async () => {
  onAndroid(31);
  await show();

  const { blurMethod, blurTarget } = mockBlurView.mock.lastCall[0];
  expect(blurMethod).toBe("dimezisBlurView");
  // expo-blur looks the target up once, when the header mounts.
  expect(blurTarget.current).toBeTruthy();
});

test("is almost opaque where there is no blur", async () => {
  onAndroid(30);
  await show();

  expect(mockBlurView).not.toHaveBeenCalled();
  expect(styleOf("glass-fill").backgroundColor).toBe(
    `${Colors.light.background}F2`,
  );
});

test("starts its rows below the status bar", async () => {
  await show();

  const { top, paddingTop } = styleOf("glass-header");
  expect(Number(top) + Number(paddingTop)).toBe(58);
  expect(screen.getByTestId("glass-header").props.className).toContain("pb-[12px]");
});

test("reports where it ends on the page", async () => {
  await show();

  await fireEvent(screen.getByTestId("glass-header"), "layout", {
    nativeEvent: { layout: { x: 0, y: -1, width: 390, height: 103 } },
  });

  expect(onHeightChange).toHaveBeenCalledWith(102);
});

test("starts above the page, so that TalkBack reads it first", async () => {
  await show();

  expect(styleOf("glass-header").top).toBeLessThan(0);
});

test.each(["light", "dark"] as const)("has an orange title in %s", async (theme) => {
  mockTheme = theme;
  await show();

  const title = screen.getByRole("header", { name: "Calendar" });
  expect(StyleSheet.flatten(title.props.style).color).toBe(Colors[theme].highlight);
});
