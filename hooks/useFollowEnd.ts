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
 * animated scrolls also send momentum events (both on Android, the end on iOS),
 * and by then the reply may have grown, which would look as if the user had
 * scrolled away. A real fling starts right after a drag ends.
 */
export function useFollowEnd() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const isFollowingRef = useRef(true);
  const isFlingingRef = useRef(false);
  /** True between a drag ending and the next scroll the app makes itself. */
  const canFlingRef = useRef(false);

  const scrollToEnd = useCallback(() => {
    if (isFollowingRef.current) {
      canFlingRef.current = false;
      scrollRef.current?.scrollToEnd({ animated: true });
    }
  }, []);

  const followEnd = useCallback(() => {
    isFollowingRef.current = true;
  }, []);

  const handleDragStart = useCallback(() => {
    isFollowingRef.current = false;
  }, []);

  const updateFollowing = useCallback(
    ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
      const distanceToEnd =
        contentSize.height - layoutMeasurement.height - contentOffset.y;

      isFollowingRef.current = distanceToEnd <= NEAR_END_PX;
    },
    [],
  );

  const handleDragEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      canFlingRef.current = true;
      updateFollowing(event);
    },
    [updateFollowing],
  );

  const handleFlingStart = useCallback(() => {
    if (!canFlingRef.current) return;

    canFlingRef.current = false;
    isFlingingRef.current = true;
    isFollowingRef.current = false;
  }, []);

  const handleFlingEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!isFlingingRef.current) return;

      isFlingingRef.current = false;
      updateFollowing(event);
      // The reply may have grown during the fling.
      scrollToEnd();
    },
    [scrollToEnd, updateFollowing],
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
