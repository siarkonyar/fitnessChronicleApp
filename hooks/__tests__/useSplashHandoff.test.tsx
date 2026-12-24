/** The native splash stays up until a screen the user can use is drawn. */
import { useSplashHandoff } from "@/hooks/useSplashHandoff";
import { MAX_SPLASH_MS, hideSplash, holdSplash } from "@/lib/splashScreen";
import { renderHook } from "@testing-library/react-native";
import * as SplashScreen from "expo-splash-screen";

let mockSegments: string[] = [];
jest.mock("expo-router", () => ({ useSegments: () => mockSegments }));
jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
}));

const FRAMES_MS = 100;

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(SplashScreen.hide).mockClear();
});
afterEach(() => jest.useRealTimers());

const open = async (segments: string[]) => {
  mockSegments = segments;
  await renderHook(() => useSplashHandoff());
  jest.advanceTimersByTime(FRAMES_MS);
};

test("stays while the start screen decides where to go", async () => {
  await open([]);
  expect(SplashScreen.hide).not.toHaveBeenCalled();
});

test("leaves sign-in to report its own background", async () => {
  await open(["signin"]);
  expect(SplashScreen.hide).not.toHaveBeenCalled();
});

test.each([[["(tabs)"]], [["(screens)", "onboarding"]], [["+not-found"]]])(
  "goes once %j is drawn",
  async (segments) => {
    await open(segments);
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
  },
);

test("never outlives its limit, whatever went wrong", () => {
  holdSplash();
  expect(SplashScreen.preventAutoHideAsync).toHaveBeenCalledTimes(1);

  jest.advanceTimersByTime(MAX_SPLASH_MS - 1);
  expect(SplashScreen.hide).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
});

test("hides on request", () => {
  hideSplash();
  expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
});
