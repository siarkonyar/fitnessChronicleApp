import { useCallback, useRef } from "react";
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from "react-native";

/** How far from the end still counts as reading the latest message. */
const NEAR_END_PX = 80;

/**
 * Keeps a chat at its end while it grows, unless the user scrolled up to read.
 *
 * Only the user's own drag or fling changes whether it follows. The app's own
 * animated scrolls also end with onMomentumScrollEnd on iOS, and by then the
 * reply may have grown, which would look as if the user had scrolled away.
 */
export function useFollowEnd() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const isFollowingRef = useRef(true);
  const isFlingingRef = useRef(false);

  const scrollToEnd = useCallback(() => {
    if (isFollowingRef.current) {
      scrollRef.current?.scrollToEnd({ animated: true });
    }
  }, []);

  const followEnd = useCallback(() => {
    isFollowingRef.current = true;
  }, []);

  const handleDragStart = useCallback(() => {
    isFollowingRef.current = false;
  }, []);

  const handleDragEnd = useCallback(
    ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
      const distanceToEnd =
        contentSize.height - layoutMeasurement.height - contentOffset.y;

      isFollowingRef.current = distanceToEnd <= NEAR_END_PX;
    },
    [],
  );

  const handleFlingStart = useCallback(() => {
    isFlingingRef.current = true;
    isFollowingRef.current = false;
  }, []);

  const handleFlingEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!isFlingingRef.current) return;

      isFlingingRef.current = false;
      handleDragEnd(event);
    },
    [handleDragEnd],
  );

  return {
    followEnd,
    scrollProps: {
      ref: scrollRef,
      onContentSizeChange: scrollToEnd,
      // The list shrinks when the keyboard opens; stay on the latest message.
      onLayout: scrollToEnd,
      onScrollBeginDrag: handleDragStart,
      onScrollEndDrag: handleDragEnd,
      onMomentumScrollBegin: handleFlingStart,
      onMomentumScrollEnd: handleFlingEnd,
    },
  };
}
