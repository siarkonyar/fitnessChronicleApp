import { act, renderHook } from "@testing-library/react-native";
import { useFollowEnd } from "../useFollowEnd";

/** A 1000px chat in a 400px window, scrolled to `y`. */
const at = (y: number) =>
  ({
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 300, height: 1000 },
      layoutMeasurement: { width: 300, height: 400 },
    },
  }) as never;

const setup = async () => {
  const { result } = await renderHook(() => useFollowEnd(0));
  const scrollToEnd = jest.fn();
  result.current.scrollProps.ref.current = { scrollToEnd } as never;
  return { result, scrollToEnd };
};

test("follows the reply as it grows", async () => {
  const { result, scrollToEnd } = await setup();

  await act(async () => result.current.scrollProps.onContentSizeChange());

  expect(scrollToEnd).toHaveBeenCalledTimes(1);
});

test("leaves the user alone while they drag and after they scroll up", async () => {
  const { result, scrollToEnd } = await setup();
  const { scrollProps } = result.current;

  scrollProps.onScrollBeginDrag();
  scrollProps.onContentSizeChange();
  scrollProps.onScrollEndDrag(at(100));
  scrollProps.onContentSizeChange();

  expect(scrollToEnd).not.toHaveBeenCalled();
});

test("follows again near the end, or when a message is sent", async () => {
  const { result, scrollToEnd } = await setup();
  const { scrollProps, followEnd } = result.current;

  scrollProps.onScrollBeginDrag();
  scrollProps.onScrollEndDrag(at(560));
  scrollProps.onContentSizeChange();
  expect(scrollToEnd).toHaveBeenCalledTimes(1);

  scrollProps.onScrollBeginDrag();
  scrollProps.onScrollEndDrag(at(0));
  followEnd();
  scrollProps.onContentSizeChange();
  expect(scrollToEnd).toHaveBeenCalledTimes(2);
});

test("the end of the app's own scroll does not stop it from following", async () => {
  const { result, scrollToEnd } = await setup();
  const { scrollProps } = result.current;

  scrollProps.onMomentumScrollEnd(at(300));
  scrollProps.onContentSizeChange();

  expect(scrollToEnd).toHaveBeenCalledTimes(1);
});

test("a fling away from the end stops it, even when the drag ended near the end", async () => {
  const { result, scrollToEnd } = await setup();
  const { scrollProps } = result.current;

  scrollProps.onScrollBeginDrag();
  scrollProps.onScrollEndDrag(at(580));
  scrollProps.onMomentumScrollBegin();
  scrollProps.onContentSizeChange();
  scrollProps.onMomentumScrollEnd(at(50));
  scrollProps.onContentSizeChange();

  expect(scrollToEnd).not.toHaveBeenCalled();
});

test("Android's momentum events for the app's own scroll do not stop it", async () => {
  const { result, scrollToEnd } = await setup();
  const { scrollProps } = result.current;

  scrollProps.onContentSizeChange();
  scrollProps.onMomentumScrollBegin();
  scrollProps.onContentSizeChange();
  scrollProps.onMomentumScrollEnd(at(300));
  scrollProps.onContentSizeChange();

  expect(scrollToEnd).toHaveBeenCalledTimes(3);
});

describe("when the room above the chat changes", () => {
  const setUpRoom = async () => {
    const { result, rerender } = await renderHook(
      ({ room }: { room: number }) => useFollowEnd(room),
      { initialProps: { room: 100 } },
    );
    const scrollTo = jest.fn();
    const scrollToEnd = jest.fn();
    result.current.scrollProps.ref.current = { scrollTo, scrollToEnd } as never;
    /** Scrolls up to `y` by hand, which stops the following. */
    const readAt = (y: number) => {
      result.current.scrollProps.onScrollBeginDrag();
      result.current.scrollProps.onScroll(at(y));
      result.current.scrollProps.onScrollEndDrag(at(y));
    };
    return { rerender, scrollTo, readAt };
  };

  test.each([
    ["less", 76, 226],
    ["more", 124, 274],
  ])("keeps the message being read in place with %s room", async (_name, room, y) => {
    const { rerender, scrollTo, readAt } = await setUpRoom();
    readAt(250);

    await rerender({ room });

    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith({ y, animated: false });
  });

  test("does not scroll past the start", async () => {
    const { rerender, scrollTo, readAt } = await setUpRoom();
    readAt(10);

    await rerender({ room: 76 });

    expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: false });
  });

  test("stays at the start of the chat, and leaves the end to the following", async () => {
    const { rerender, scrollTo, readAt } = await setUpRoom();
    await rerender({ room: 124 });
    expect(scrollTo).not.toHaveBeenCalled();

    readAt(0);
    await rerender({ room: 76 });
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

test("stays at the top after a tap on the tab, until it is told to follow", async () => {
  const { result, scrollToEnd } = await setup();
  const scrollTo = jest.fn();
  const { scrollProps, scrollToTop, followEnd } = result.current;
  scrollProps.ref.current = { scrollTo, scrollToEnd } as never;

  scrollToTop();
  expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });

  // The reply grows, the keyboard opens, and the scroll to the top ends.
  scrollProps.onContentSizeChange();
  scrollProps.onLayout();
  scrollProps.onMomentumScrollBegin();
  scrollProps.onMomentumScrollEnd(at(0));
  expect(scrollToEnd).not.toHaveBeenCalled();

  followEnd();
  scrollProps.onContentSizeChange();
  expect(scrollToEnd).toHaveBeenCalledTimes(1);
});

test("a tap on the tab also stops a fling", async () => {
  const { result, scrollToEnd } = await setup();
  const { scrollProps, scrollToTop } = result.current;
  scrollProps.ref.current = { scrollTo: jest.fn(), scrollToEnd } as never;
  scrollProps.onScrollBeginDrag();
  scrollProps.onScrollEndDrag(at(300));
  scrollProps.onMomentumScrollBegin();

  scrollToTop();
  // The fling ends near the end, before the scroll to the top has begun.
  scrollProps.onMomentumScrollEnd(at(580));

  expect(scrollToEnd).not.toHaveBeenCalled();
});
