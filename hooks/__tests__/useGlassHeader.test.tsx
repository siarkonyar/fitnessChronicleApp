/** How a page below a glass header learns the header's height. */
import { useGlassHeader } from "@/hooks/useGlassHeader";
import { act, renderHook } from "@testing-library/react-native";
import { Platform } from "react-native";

const mockInsets = { top: 47, bottom: 83, left: 0, right: 0 };
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => mockInsets,
}));

const setUp = () => renderHook(() => useGlassHeader());

afterEach(() => jest.restoreAllMocks());

test("starts with room for one title below the status bar", async () => {
  const { result } = await setUp();

  expect(result.current.height).toBe(102);
});

test("takes over the measured height", async () => {
  const { result } = await setUp();

  await act(async () => result.current.onHeightChange(140));

  expect(result.current.height).toBe(140);
});

test("sets the insets itself on iOS, and starts the indicator below the header", async () => {
  const { result } = await setUp();

  expect(result.current.scrollProps).toEqual({
    contentInsetAdjustmentBehavior: "never",
    contentInset: { bottom: 83 },
    automaticallyAdjustsScrollIndicatorInsets: false,
    scrollIndicatorInsets: { top: 102, bottom: 83 },
  });
});

test("adds no insets on Android", async () => {
  jest.replaceProperty(Platform, "OS", "android");

  const { result } = await setUp();

  expect(result.current.scrollProps).toEqual({});
});
