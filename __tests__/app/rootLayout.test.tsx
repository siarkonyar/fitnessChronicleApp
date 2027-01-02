/** What the root layout sets up around every page. */
import RootLayout from "@/app/_layout";
import { render } from "@testing-library/react-native";
import React from "react";

const mockOrder: string[] = [];

jest.mock("expo-status-bar", () => ({
  StatusBar: ({ style }: { style: string }) => {
    mockOrder.push(`status bar ${style}`);
    return null;
  },
}));
jest.mock("expo-router", () => {
  const Stack = Object.assign(
    ({ children }: { children: React.ReactNode }) => {
      mockOrder.push("pages");
      return children;
    },
    {
      Screen: () => null,
      Protected: ({ children }: { children: React.ReactNode }) => children,
    },
  );
  return {
    Stack,
    DarkTheme: {},
    DefaultTheme: {},
    ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
  };
});
jest.mock("@/lib/firebase/emulators", () => ({ isUsingEmulators: false }));
jest.mock("@/context/ConnectivityContext", () => ({
  ConnectivityProvider: ({ children }: { children: React.ReactNode }) =>
    children,
}));
jest.mock("@/context/SheetBlurTargetContext", () => ({
  SheetModalProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/context/AuthContext", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({ user: null, authLoading: false, isAuthenticated: false }),
}));
jest.mock("@/hooks/useAnalyticsConsent", () => ({
  useAnalyticsConsent: jest.fn(),
}));
jest.mock("@/hooks/usePendingExercises", () => ({
  useSendPendingExercises: jest.fn(),
}));
jest.mock("@/hooks/useScreenTracking", () => ({ useScreenTracking: jest.fn() }));
jest.mock("@/hooks/useSplashHandoff", () => ({ useSplashHandoff: jest.fn() }));
jest.mock("@/hooks/useProgramWidget", () => ({ useProgramWidget: jest.fn() }));
jest.mock("@/hooks/useTrainingWidget", () => ({ useTrainingWidget: jest.fn() }));
jest.mock("@/hooks/useColorScheme", () => ({ useColorScheme: () => "light" }));
jest.mock("@/lib/splashScreen", () => ({ holdSplash: jest.fn() }));
jest.mock("@/lib/analytics/posthog", () => ({ posthog: null }));
jest.mock("@/lib/queryCache", () => ({
  CACHE_MAX_AGE_MS: 0,
  createAccountQueryCache: () => ({ client: {}, persister: {} }),
}));
jest.mock("@tanstack/react-query-persist-client", () => ({
  PersistQueryClientProvider: ({ children }: { children: React.ReactNode }) =>
    children,
}));
jest.mock("@react-native-community/netinfo", () => ({
  addEventListener: jest.fn(),
}));
jest.mock("@react-native-firebase/app", () => ({ getApp: jest.fn() }));
jest.mock("@react-native-firebase/app-check", () => ({
  initializeAppCheck: jest.fn(async () => undefined),
  ReactNativeFirebaseAppCheckProvider: class {
    configure() {}
  },
}));
jest.mock("expo-application", () => ({ nativeApplicationVersion: "1" }));
jest.mock("expo-dev-client", () => ({}));
jest.mock("expo-font", () => ({ useFonts: () => [true, null] }));
jest.mock("posthog-react-native", () => ({ PostHogProvider: () => null }));
jest.mock("react-native-reanimated", () => ({}));
jest.mock("@/global.css", () => ({}));
jest.mock("react-native-gesture-handler", () => ({
  GestureHandlerRootView: ({ children }: { children: React.ReactNode }) =>
    children,
}));

// Without it, the status bar falls back to light icons once sign-in closes,
// and they cannot be seen on a light page. It must come before the pages,
// because the status bar mounted last wins.
test("gives every page icons in the theme's colour, before the pages", async () => {
  await render(<RootLayout />);

  expect(mockOrder.slice(0, 2)).toEqual(["status bar auto", "pages"]);
});
