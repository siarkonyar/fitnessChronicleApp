/** How a page below a glass header learns the header's height. */
import { useGlassHeader } from "@/hooks/useGlassHeader";
import { act, renderHook } from "@testing-library/react-native";
import { Dimensions, Platform } from "react-native";

const mockInsets = { top: 47, bottom: 83, left: 0, right: 0 };
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => mockInsets,
}));

const window = Dimensions.get("window");
const setFontScale = (fontScale: number) =>
  Dimensions.set({ window: { ...window, fontScale } });

/** One line of 32, and a second row of 24 that can be left out. */
const setUp = (hasSecondRow = true) =>
  renderHook(
    ({ hasSecondRow }: { hasSecondRow: boolean }) =>
      useGlassHeader({
        rowsHeight: (scale) => 32 * scale + (hasSecondRow ? 24 : 0),
      }),
    { initialProps: { hasSecondRow } },
  );

beforeEach(() => setFontScale(1));
afterEach(() => jest.restoreAllMocks());
afterAll(() => Dimensions.set({ window }));

test("knows the height before anything is measured", async () => {
  const { result } = await setUp();

  // 47 + 11 above the rows, 12 below them.
  expect(result.current.height).toBe(126);
});

test("grows with the text size", async () => {
  setFontScale(2);

  const { result } = await setUp();

  expect(result.current.height).toBe(158);
});

test("takes over the measured height, but not a rounding difference", async () => {
  const { result } = await setUp();

  await act(async () => result.current.onHeightChange(126.33));
  expect(result.current.height).toBe(126);

  await act(async () => result.current.onHeightChange(140));
  expect(result.current.height).toBe(140);
});

test("follows a row that leaves at once, and stays corrected", async () => {
  const { result, rerender } = await setUp();
  await act(async () => result.current.onHeightChange(140));

  await rerender({ hasSecondRow: false });

  expect(result.current.height).toBe(116);
});

test("sets the insets itself on iOS, and starts the indicator below the header", async () => {
  const { result } = await setUp();

  expect(result.current.scrollProps).toEqual({
    contentInsetAdjustmentBehavior: "never",
    contentInset: { bottom: 83 },
    automaticallyAdjustsScrollIndicatorInsets: false,
    scrollIndicatorInsets: { top: 126, bottom: 83 },
  });
});

test("adds no insets on Android", async () => {
  jest.replaceProperty(Platform, "OS", "android");

  const { result } = await setUp();

  expect(result.current.scrollProps).toEqual({});
});
