/** Splash: picks the first screen, and checks for a dead streak once per launch. */
import Splash from "@/app/index";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { queryKeys } from "@/constants/QueryKeys";
import { act, render, screen } from "@testing-library/react-native";
import React from "react";

const mockUpdateStreak = jest.fn();
const mockRedirect = jest.fn();
const mockGetSignedInRoute = jest.fn();
let mockIsAuthenticated = true;
let mockRenders = 0;

// Every render reads the theme. An update that triggers itself renders without
// end and would hang the run, so stop it with an error instead.
jest.mock("@/hooks/useColorScheme", () => ({
  useColorScheme: () => {
    mockRenders += 1;
    if (mockRenders > 100) throw new Error("The splash never stops rendering");
    return "light";
  },
}));
jest.mock("expo-router", () => ({
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
}));
jest.mock("@/lib/startRoute", () => ({
  getSignedInRoute: () => mockGetSignedInRoute(),
}));
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    isAuthenticated: mockIsAuthenticated,
    authLoading: false,
  }),
}));
jest.mock("@/context/ConnectivityContext", () => ({
  useConnectivity: () => ({ isOnline: false }),
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleQueryError: jest.fn(),
    handleMutationError: jest.fn(),
  }),
}));
jest.mock("@/lib/firebase/streaks", () => ({
  updateStreak: () => mockUpdateStreak(),
}));
jest.mock("@/lib/firebase/exercise", () => ({}));
jest.mock("@/lib/firebase/label", () => ({}));
jest.mock("@/components/LogoIcon", () => () => null);
/** Long enough for a repeating update to show itself. */
const pause = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });

const show = () =>
  render(<Splash />, { wrapper: queryWrapper(createTestQueryClient()) });

beforeEach(() => {
  mockRenders = 0;
  mockIsAuthenticated = true;
  mockUpdateStreak.mockReset().mockResolvedValue(undefined);
  mockRedirect.mockReset();
  mockGetSignedInRoute.mockReset().mockReturnValue(new Promise(() => undefined));
});

test("updates the streak once, however often the splash renders", async () => {
  const view = await show();
  await pause();
  await view.rerender(<Splash />);
  await pause();

  expect(mockUpdateStreak).toHaveBeenCalledTimes(1);
});

test("does not repeat an update that failed", async () => {
  mockUpdateStreak.mockRejectedValue(new Error("unavailable"));

  await show();
  await pause();

  expect(mockUpdateStreak).toHaveBeenCalledTimes(1);
});

test("waits for a signed-in user", async () => {
  mockIsAuthenticated = false;
  const view = await show();
  await pause();
  expect(mockUpdateStreak).not.toHaveBeenCalled();

  mockIsAuthenticated = true;
  await view.rerender(<Splash />);
  await pause();

  expect(mockUpdateStreak).toHaveBeenCalledTimes(1);
});

test("has the streak read again after the update", async () => {
  const client = createTestQueryClient();
  client.setQueryData(queryKeys.streak.all, 4);
  client.setQueryData(queryKeys.exerciseNames.all, ["bench"]);

  await render(<Splash />, { wrapper: queryWrapper(client) });
  await pause();

  const isInvalidated = (key: readonly string[]) =>
    client.getQueryState(key)?.isInvalidated;
  expect(isInvalidated(queryKeys.streak.all)).toBe(true);
  expect(isInvalidated(queryKeys.exerciseNames.all)).toBe(false);
});

test("opens sign-in at once for a signed-out user", async () => {
  mockIsAuthenticated = false;
  await show();

  expect(mockRedirect).toHaveBeenCalledWith("/signin");
  expect(mockGetSignedInRoute).not.toHaveBeenCalled();
});

test("keeps the logo until a signed-in user's screen is known", async () => {
  let resolveRoute: (route: string) => void = () => undefined;
  mockGetSignedInRoute.mockReturnValue(
    new Promise((resolve) => {
      resolveRoute = resolve;
    }),
  );
  await show();
  await pause();
  expect(screen.getByTestId("splash-logo")).toBeTruthy();
  expect(mockRedirect).not.toHaveBeenCalled();

  await act(async () => resolveRoute("/(tabs)"));
  expect(mockRedirect).toHaveBeenCalledWith("/(tabs)");
});
