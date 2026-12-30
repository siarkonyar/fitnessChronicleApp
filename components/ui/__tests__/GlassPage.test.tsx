/** The glass header of the tabs, and the page that scrolls behind it. */
import { GlassPage } from "@/components/ui/GlassPage";
import { GlassTitle } from "@/components/ui/GlassHeader";
import { setMeasuredHeight } from "@/components/ui/__tests__/measureMock";
import { Colors } from "@/constants/Colors";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import type { TestInstance } from "test-renderer";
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
const show = (loading = false) =>
  render(
    <GlassPage
      loading={loading}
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
  setMeasuredHeight(103);
  mockTheme = "light";
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test.each([
  ["light", "33"],
  ["dark", "38"],
] as const)("is a thin tint of the background over a blur in %s", async (theme, alpha) => {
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

test("reports where it ends before anything is drawn", async () => {
  await show();

  // One pixel of it is above the page.
  expect(onHeightChange.mock.calls).toEqual([[102]]);
});

test("reports a row that comes or goes in the same frame", async () => {
  const view = await show();
  setMeasuredHeight(127);

  await view.rerender(
    <GlassPage header={<GlassTitle>Two rows</GlassTitle>} onHeaderHeight={onHeightChange}>
      <Text>content</Text>
    </GlassPage>,
  );

  expect(onHeightChange).toHaveBeenLastCalledWith(126);
});

test("waits for the layout event when it cannot be measured yet", async () => {
  setMeasuredHeight(0);
  await show();

  expect(onHeightChange).not.toHaveBeenCalled();
});

test("reports later changes of its size", async () => {
  await show();

  await fireEvent(screen.getByTestId("glass-header"), "layout", {
    nativeEvent: { layout: { x: 0, y: -1, width: 390, height: 151 } },
  });

  expect(onHeightChange).toHaveBeenLastCalledWith(150);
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

test.each(["light", "dark"] as const)(
  "swaps the colours, equally transparent, in %s",
  async (theme) => {
    mockTheme = theme;
    await show();
    const alpha = String(styleOf("glass-fill").backgroundColor).slice(-2);
    await screen.unmount();

    await render(
      <GlassPage
        tone="highlight"
        header={<GlassTitle>Profile</GlassTitle>}
        onHeaderHeight={onHeightChange}
      >
        <Text>content</Text>
      </GlassPage>,
    );

    expect(styleOf("glass-fill").backgroundColor).toBe(
      `${Colors[theme].highlight}${alpha}`,
    );
    const title = screen.getByRole("header", { name: "Profile" });
    expect(StyleSheet.flatten(title.props.style).color).toBe(Colors[theme].text);
  },
);

/** Whether the element is in a view that fades, as a skeleton does. */
const isInFadingView = (element: TestInstance | null): boolean =>
  element !== null &&
  (StyleSheet.flatten(element.props.style)?.opacity !== undefined ||
    isInFadingView(element.parent));

test("fades its title while loading, but not the glass", async () => {
  await show(true);
  const hidden = { includeHiddenElements: true };

  expect(isInFadingView(screen.getByText("Calendar", hidden))).toBe(true);
  expect(isInFadingView(screen.getByText("content", hidden))).toBe(true);
  expect(isInFadingView(screen.getByTestId("glass-fill", hidden))).toBe(false);
  // The page announces that it loads, once.
  expect(screen.getAllByLabelText("Loading")).toHaveLength(1);
  expect(screen.queryByRole("header")).toBeNull();
});
