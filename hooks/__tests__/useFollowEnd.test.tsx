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
  const { result } = await renderHook(() => useFollowEnd());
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
