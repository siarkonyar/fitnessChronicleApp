/** Keeps an opened panel in sight while the keyboard and the page move. */
import { useKeepInView, type KeepInViewOptions } from "@/hooks/useKeepInView";
import { act, renderHook } from "@testing-library/react-native";
import {
  Keyboard,
  type LayoutChangeEvent,
  type ScrollViewInstance,
  type ViewInstance,
} from "react-native";

jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);

const PAGE_TOP = 100;
const PAGE_HEIGHT = 600;

const at = (y: number, height: number) =>
  ({
    measureInWindow: (answer: (...frame: number[]) => void) =>
      answer(0, y, 390, height),
  }) as unknown as ViewInstance;

/** A panel of 240, 500 below the start of a page that is not scrolled. */
const PANEL = at(PAGE_TOP + 500, 240);

const scrollTo = jest.fn();
let pageHeight: number;
let showKeyboard: () => void;
const stopListening = jest.fn();

const page = {
  current: {
    measureInWindow: (answer: (...frame: number[]) => void) =>
      answer(0, PAGE_TOP, 390, pageHeight),
    getInnerViewRef: () => at(PAGE_TOP, 2000),
    scrollTo,
  } as unknown as ScrollViewInstance,
};

const layout = (height: number) =>
  ({ nativeEvent: { layout: { height } } }) as LayoutChangeEvent;

const wait = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const setUp = (options?: KeepInViewOptions) =>
  renderHook(() => useKeepInView(page, options));

beforeEach(() => {
  jest.useFakeTimers();
  pageHeight = PAGE_HEIGHT;
  jest.spyOn(Keyboard, "addListener").mockImplementation((event, listener) => {
    if (event === "keyboardDidShow") showKeyboard = listener as () => void;
    return { remove: stopListening } as unknown as ReturnType<
      typeof Keyboard.addListener
    >;
  });
  jest.spyOn(Keyboard, "metrics").mockReturnValue(undefined);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test("scrolls to a panel once it has slid open", async () => {
  const { result } = await setUp();

  result.current.keep(PANEL, { now: true });
  await wait(200);
  expect(scrollTo).not.toHaveBeenCalled();

  await wait(200);
  expect(scrollTo).toHaveBeenCalledTimes(1);
  expect(scrollTo).toHaveBeenCalledWith({ y: 148, animated: true });
});

// A sheet puts its page back at the start until it is fully open.
test("waits for its sheet to open before it scrolls", async () => {
  const { result } = await setUp({ isInSheet: true });

  result.current.keep(PANEL, { now: true });
  await wait(1000);
  expect(scrollTo).not.toHaveBeenCalled();

  result.current.onSheetChange(0);
  await wait(100);
  expect(scrollTo).toHaveBeenCalledTimes(1);
  expect(scrollTo).toHaveBeenCalledWith({ y: 148, animated: true });
});

test("waits again the next time its sheet opens", async () => {
  const { result } = await setUp({ isInSheet: true });
  result.current.onSheetChange(0);
  result.current.onSheetChange(-1);

  result.current.keep(PANEL, { now: true });
  await wait(1000);

  expect(scrollTo).not.toHaveBeenCalled();
});

test("leaves the page alone until the keyboard is up, if not asked to now", async () => {
  const { result } = await setUp();
  result.current.keep(PANEL, { now: false });
  await wait(1000);
  expect(scrollTo).not.toHaveBeenCalled();

  showKeyboard();
  await wait(100);
  expect(scrollTo).toHaveBeenCalledTimes(1);
});

test("shows the panel above a keyboard that covers the page", async () => {
  jest
    .spyOn(Keyboard, "metrics")
    .mockReturnValue({ screenX: 0, screenY: 450, width: 390, height: 336 });
  const { result } = await setUp({ isKeyboardOver: true, bottomInset: 80 });
  result.current.keep(PANEL, { now: true });

  await wait(400);

  // 748 is the end of the panel; 350 of the page is above the keyboard.
  expect(scrollTo).toHaveBeenCalledWith({ y: 398, animated: true });
});

test("leaves room for what covers the end of the page without a keyboard", async () => {
  const { result } = await setUp({ isKeyboardOver: true, bottomInset: 80 });
  result.current.keep(PANEL, { now: true });

  await wait(400);

  expect(scrollTo).toHaveBeenCalledWith({ y: 228, animated: true });
});

test("treats the part behind a header as covered", async () => {
  // 500 below the start of the page's view, once it is scrolled by 450.
  const scrolled = 450;
  const panel = at(PAGE_TOP + 500 - scrolled, 240);
  const scrolledPage = {
    current: {
      ...page.current,
      getInnerViewRef: () => at(PAGE_TOP - scrolled, 2000),
    } as unknown as ScrollViewInstance,
  };
  const { result } = await renderHook(() =>
    useKeepInView(scrolledPage, { topInset: 110 }),
  );
  result.current.keep(panel, { now: true });

  await wait(400);

  // The panel starts 8 below the header, not behind it.
  expect(scrollTo).toHaveBeenCalledWith({ y: 382, animated: true });
});

test("fits a panel between a header and the keyboard", async () => {
  jest
    .spyOn(Keyboard, "metrics")
    .mockReturnValue({ screenX: 0, screenY: 550, width: 390, height: 236 });
  const { result } = await setUp({ isKeyboardOver: true, topInset: 110 });
  result.current.keep(PANEL, { now: true });

  await wait(400);

  // The end of the panel, 748, comes to the keyboard's edge, 450 down the page.
  expect(scrollTo).toHaveBeenCalledWith({ y: 298, animated: true });
});

test("scrolls once a shrinking page has come to rest", async () => {
  const { result } = await setUp();
  result.current.onLayout(layout(PAGE_HEIGHT));
  result.current.keep(PANEL, { now: false });

  for (const height of [500, 400, 300]) {
    pageHeight = height;
    result.current.onLayout(layout(height));
    await wait(16);
  }
  expect(scrollTo).not.toHaveBeenCalled();

  await wait(100);
  expect(scrollTo).toHaveBeenCalledTimes(1);
  expect(scrollTo).toHaveBeenCalledWith({ y: 448, animated: true });
});

test("does not scroll back when the page grows again", async () => {
  const { result } = await setUp();
  result.current.onLayout(layout(300));
  result.current.keep(PANEL, { now: false });

  result.current.onLayout(layout(PAGE_HEIGHT));
  await wait(1000);

  expect(scrollTo).not.toHaveBeenCalled();
});

test("stops when the panel closes, but not for a panel opened since", async () => {
  const { result } = await setUp();
  const stopFirst = result.current.keep(at(0, 10), { now: true });
  const stopSecond = result.current.keep(PANEL, { now: true });
  stopFirst();
  await wait(400);
  expect(scrollTo).toHaveBeenCalledTimes(1);

  stopSecond();
  showKeyboard();
  await wait(1000);
  expect(scrollTo).toHaveBeenCalledTimes(1);
});

test("stops listening when it is gone", async () => {
  const { result, unmount } = await setUp();
  result.current.keep(PANEL, { now: true });

  await unmount();
  await wait(1000);

  expect(stopListening).toHaveBeenCalled();
  expect(scrollTo).not.toHaveBeenCalled();
});
