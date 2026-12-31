/** Developer Tools: lists the rarely shown screens, in development builds only. */
import DevTools from "@/app/(screens)/devTools";
import DevToolsLayout from "@/app/(screens)/devTools/_layout";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockAskForConsent = jest.fn();

jest.mock("expo-router", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  return {
    router: {
      push: (href: unknown) => mockPush(href),
      replace: (href: unknown) => mockReplace(href),
    },
    useNavigation: () => ({ setOptions: jest.fn() }),
    useIsFocused: () => true,
    Slot: () => <MockText>slot</MockText>,
    Redirect: ({ href }: { href: string }) => <MockText>{`redirect:${href}`}</MockText>,
  };
});
jest.mock("@/lib/analytics/consentPrompt", () => ({
  askForAnalyticsConsent: () => mockAskForConsent(),
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const globalWithDev = global as typeof global & { __DEV__: boolean };

afterEach(() => {
  globalWithDev.__DEV__ = true;
  jest.clearAllMocks();
});

test.each([
  ["Onboarding", { pathname: "/(screens)/onboarding", params: { preview: "true" } }],
  ["Coach Animations", "/(screens)/devTools/coach"],
  ["Sign In", { pathname: "/signin", params: { preview: "true" } }],
])("opens %s", async (title, href) => {
  await render(<DevTools />);

  await fireEvent.press(screen.getByText(title));

  expect(mockPush).toHaveBeenCalledWith(href);
});

test("replays the splash in place of the current screen", async () => {
  await render(<DevTools />);

  await fireEvent.press(screen.getByText("Splash"));

  expect(mockReplace).toHaveBeenCalledWith("/");
});

test("shows the consent prompt", async () => {
  mockAskForConsent.mockResolvedValue(true);
  await render(<DevTools />);

  await fireEvent.press(screen.getByText("Analytics Consent Prompt"));

  expect(mockAskForConsent).toHaveBeenCalledTimes(1);
});

test("renders the route in a development build", async () => {
  await render(<DevToolsLayout />);

  expect(screen.getByText("slot")).toBeTruthy();
});

test("redirects away from the route in a release build", async () => {
  globalWithDev.__DEV__ = false;

  await render(<DevToolsLayout />);

  expect(screen.getByText("redirect:/(tabs)")).toBeTruthy();
  expect(screen.queryByText("slot")).toBeNull();
});
