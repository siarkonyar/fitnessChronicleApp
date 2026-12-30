import { useEffect, useRef } from "react";
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from "react-native";

/** How long a released wheel may take to start rolling on by itself. */
const ROLL_START_MS = 100;

interface WheelScrollOptions {
  /** Until the wheel's width is known, the offset of an item is not. */
  isMeasured: boolean;
  columnWidth: number;
  /** The item to keep in the middle, or -1 for none. */
  selectedIndex: number;
  /** Called with the item in the middle when a swipe comes to rest. */
  onSettle: (index: number) => void;
}

/** Scrolls a wheel to its selected item, and reports where a swipe ends. */
export function useWheelScroll({
  isMeasured,
  columnWidth,
  selectedIndex,
  onSettle,
}: WheelScrollOptions) {
  const scrollRef = useRef<ScrollViewInstance>(null);

  // Follows the selection, with a visible move only when that itself changed.
  const shownIndex = useRef(-1);
  useEffect(() => {
    if (!isMeasured || selectedIndex === -1) return;
    const animated =
      shownIndex.current !== -1 && shownIndex.current !== selectedIndex;
    shownIndex.current = selectedIndex;

    const frame = requestAnimationFrame(() =>
      scrollRef.current?.scrollTo({ x: selectedIndex * columnWidth, animated }),
    );
    return () => cancelAnimationFrame(frame);
  }, [isMeasured, selectedIndex, columnWidth]);

  // iOS also reports the end of a scrollTo as the end of momentum, so only a
  // wheel that the user has let go of counts.
  const isReleased = useRef(false);
  const restTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(restTimer.current), []);

  const settle = (x: number) => {
    clearTimeout(restTimer.current);
    if (!isReleased.current) return;
    isReleased.current = false;
    onSettle(Math.round(x / columnWidth));
  };

  type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;
  const scrollHandlers = {
    onScrollBeginDrag: () => {
      clearTimeout(restTimer.current);
      isReleased.current = false;
    },
    onScrollEndDrag: ({ nativeEvent }: ScrollEvent) => {
      const { x } = nativeEvent.contentOffset;
      isReleased.current = true;
      // Let go exactly on an item, the wheel does not roll on.
      clearTimeout(restTimer.current);
      restTimer.current = setTimeout(() => settle(x), ROLL_START_MS);
    },
    onMomentumScrollBegin: () => clearTimeout(restTimer.current),
    onMomentumScrollEnd: ({ nativeEvent }: ScrollEvent) =>
      settle(nativeEvent.contentOffset.x),
  };

  return { scrollRef, scrollHandlers };
}
