import { RoundedButton } from "@/components/RoundButton";
import ShareBubble from "@/components/ShareBubble";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import type { DragSignal } from "@/hooks/useDragSignal";
import { bubbleRoom, type BubbleRoom } from "@/lib/bubblePlacement";
import { isPageCovered } from "@/lib/pageCover";
import { onScreenshot } from "@/lib/screenshots";
import { useNavigation } from "expo-router";
import React, { useEffect, useRef, useState, type RefObject } from "react";
import {
  AccessibilityInfo,
  Platform,
  View,
  type ScrollViewInstance,
  type ViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BUBBLE_VISIBLE_MS = 8000;
/**
 * A screenshot is reported a moment after it was taken. This soon after the
 * page opened, it may still show the previous one.
 */
const PAGE_SETTLE_MS = 1000;

type ShareWorkoutButtonProps = {
  onPress: () => void;
  /** The scroll view the button is in, which decides whether it is on screen. */
  scrollRef: RefObject<ScrollViewInstance | null>;
  /** The same scroll view's drags. */
  dragSignal: DragSignal;
  /** How much of the scroll view's top is behind the page's header. */
  coveredTop: number;
};

/**
 * Opens the share sheet for a day's workout. When the user takes a screenshot
 * with the button on screen, a bubble points out that it is there.
 */
export default function ShareWorkoutButton({
  onPress,
  scrollRef,
  dragSignal,
  coveredTop,
}: ShareWorkoutButtonProps) {
  // An object, so that every screenshot restarts the timer below.
  const [bubble, setBubble] = useState<{ room: BubbleRoom } | null>(null);
  const buttonRef = useRef<ViewInstance>(null);
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const isLoading = useSkeletonBlock() !== null;

  // On iOS the page continues behind the tab bar, which the inset includes.
  const coveredBottom = Platform.OS === "ios" ? insets.bottom : 0;

  useEffect(() => {
    if (isLoading) return;

    // Hidden tabs stop their effects, so this starts again on each visit.
    const openedAt = Date.now();
    const canShow = () => navigation.isFocused() && !isPageCovered();

    return onScreenshot(() => {
      if (Date.now() - openedAt < PAGE_SETTLE_MS || !canShow()) return;

      scrollRef.current?.measureInWindow((_x, pageTop, _width, pageHeight) => {
        buttonRef.current?.measureInWindow((_bx, top, _bWidth, height) => {
          // Measuring takes a moment, in which the user may have moved on.
          if (!canShow()) return;

          const room = bubbleRoom(
            { top, bottom: top + height },
            {
              top: pageTop + coveredTop,
              bottom: pageTop + pageHeight - coveredBottom,
            },
          );
          setBubble(room && { room });
        });
      });
    });
  }, [isLoading, navigation, scrollRef, coveredTop, coveredBottom]);

  useEffect(() => {
    if (!bubble) return;

    AccessibilityInfo.announceForAccessibility(
      "The Share workout button shares your workout as a card.",
    );
    const timer = setTimeout(() => setBubble(null), BUBBLE_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [bubble]);

  // Scrolling would push the bubble out of the room it was given.
  useEffect(
    () => dragSignal.subscribe(() => setBubble(null)),
    [dragSignal],
  );

  // A hidden tab keeps its state but stops its effects, timer included.
  // Without this, an old bubble would be there again on return.
  useEffect(() => () => setBubble(null), []);

  const handlePress = () => {
    setBubble(null);
    onPress();
  };

  return (
    <View ref={buttonRef} collapsable={false}>
      <RoundedButton
        icon="upload"
        accessibilityLabel="Share workout"
        onPress={handlePress}
      />
      {bubble && (
        <ShareBubble room={bubble.room} onPress={handlePress} />
      )}
    </View>
  );
}
