/** The tab bar: which tabs it has, its colours, and the tap it gives on a press. */
import TabLayout from "@/app/(tabs)/_layout";
import { Colors } from "@/constants/Colors";
import { act, render, screen } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform } from "react-native";

const mockGetHapticsEnabled = jest.fn();
const mockNativeTabs = jest.fn();
const mockTrigger = jest.fn();

jest.mock("expo-router/native-tabs", () => {
  const { Text: MockText, View: MockView } = jest.requireActual("react-native");
  function NativeTabs(props: { children: React.ReactNode }) {
    mockNativeTabs(props);
    return <MockView>{props.children}</MockView>;
  }
  function Trigger(props: { name: string; children: React.ReactNode }) {
    mockTrigger(props);
    return <MockView testID={`tab-${props.name}`}>{props.children}</MockView>;
  }
  Trigger.Icon = function Icon() {
    return null;
  };
  Trigger.Label = function Label({ children }: { children: string }) {
    return <MockText>{children}</MockText>;
  };
  NativeTabs.Trigger = Trigger;
  return { NativeTabs };
});
jest.mock("@/context/ChatContext", () => ({
  ChatProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/context/ActiveProgramContext", () => ({
  ActiveProgramProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/hooks/useColorScheme", () => ({ useColorScheme: () => "light" }));
jest.mock("@/lib/offlineStorage", () => ({
  getHapticsEnabled: () => mockGetHapticsEnabled(),
}));
jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Medium: "medium" },
}));

const impactAsync = jest.mocked(Haptics.impactAsync);

const tabBarProps = () => mockNativeTabs.mock.lastCall[0];
/** Presses a tab and lets the haptic, which nothing awaits, run to its end. */
const pressTab = () =>
  act(async () => {
    tabBarProps().screenListeners.tabPress();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

beforeEach(() => {
  mockGetHapticsEnabled.mockResolvedValue(true);
  impactAsync.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("shows the tabs in order, each with its label", async () => {
  await render(<TabLayout />);

  const tabs = screen.getAllByTestId(/^tab-/).map((tab) => tab.props.testID);
  const labels = screen.getAllByText(/./).map((label) => label.props.children);
  expect(tabs).toEqual(["tab-index", "tab-ai", "tab-calendar", "tab-profile"]);
  expect(labels).toEqual(["Home", "Coach", "Calendar", "Profile"]);
});

test("keeps hidden tabs from running effects", async () => {
  await render(<TabLayout />);

  expect(tabBarProps().activityEnabled).toBe(true);
});

test("leaves the bar's surface and resting colours to iOS", async () => {
  await render(<TabLayout />);

  expect(tabBarProps().tintColor).toBe(Colors.light.tabIconSelected);
  expect(tabBarProps()).not.toHaveProperty("backgroundColor");
  expect(tabBarProps()).not.toHaveProperty("blurEffect");
  expect(tabBarProps()).not.toHaveProperty("iconColor");
});

test("uses the app's colours on Android", async () => {
  jest.replaceProperty(Platform, "OS", "android");

  await render(<TabLayout />);

  expect(tabBarProps()).toMatchObject({
    backgroundColor: Colors.light.tabBackGround,
    iconColor: {
      default: Colors.light.tabIconDefault,
      selected: Colors.light.cardBackground,
    },
    indicatorColor: Colors.light.highlight,
    labelStyle: {
      default: { color: Colors.light.tabIconDefault },
      selected: { color: Colors.light.text },
    },
    labelVisibilityMode: "labeled",
  });
});

const TABS = ["index", "ai", "calendar", "profile"];

// The pages add their own insets on iOS. On Android the automatic one is the
// only thing that keeps their content above the bar.
test.each([
  ["ios", true],
  ["android", false],
] as const)("the automatic insets on %s: switched off = %s", async (os, isOff) => {
  jest.replaceProperty(Platform, "OS", os);

  await render(<TabLayout />);

  for (const name of TABS) {
    expect(mockTrigger).toHaveBeenCalledWith(
      expect.objectContaining({ name, disableAutomaticContentInsets: isOff }),
    );
  }
});

test("leaves scrolling to the top to the pages", async () => {
  await render(<TabLayout />);

  for (const name of TABS) {
    expect(mockTrigger).toHaveBeenCalledWith(
      expect.objectContaining({ name, disableScrollToTop: true }),
    );
  }
});

test("gives a medium tap when a tab is pressed", async () => {
  await render(<TabLayout />);

  await pressTab();

  expect(impactAsync).toHaveBeenCalledTimes(1);
  expect(impactAsync).toHaveBeenCalledWith("medium");
});

test("gives no tap when haptics are switched off", async () => {
  mockGetHapticsEnabled.mockResolvedValue(false);
  await render(<TabLayout />);

  await pressTab();

  expect(impactAsync).not.toHaveBeenCalled();
});

test("gives no tap on Android", async () => {
  jest.replaceProperty(Platform, "OS", "android");
  await render(<TabLayout />);

  await pressTab();

  expect(impactAsync).not.toHaveBeenCalled();
});

test.each([
  ["reading the setting", () => mockGetHapticsEnabled.mockRejectedValue(new Error("storage"))],
  ["the tap itself", () => impactAsync.mockRejectedValue(new Error("no engine"))],
])("logs and carries on when %s fails", async (_name, fail) => {
  const logged = jest.spyOn(console, "error").mockImplementation(() => undefined);
  fail();
  await render(<TabLayout />);

  await pressTab();

  expect(logged).toHaveBeenCalledTimes(1);
});
