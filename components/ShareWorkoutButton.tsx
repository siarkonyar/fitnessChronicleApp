import { RoundedButton } from "@/components/RoundButton";
import ShareBubble from "@/components/ShareBubble";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { bubblePlacement, type BubblePlacement } from "@/lib/bubblePlacement";
import { isAnySheetOpen } from "@/lib/openSheets";
import { onScreenshot } from "@/lib/screenshots";
import { useNavigation } from "expo-router";
import React, { useEffect, useRef, useState, type RefObject } from "react";
import {
  AccessibilityInfo,
  Platform,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
  type ViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BUBBLE_VISIBLE_MS = 8000;
/** Room for the bubble and its tail, at the normal text size. */
const BUBBLE_SPACE = 110;

type ShareWorkoutButtonProps = {
  onPress: () => void;
  /** The scroll view the button is in, which decides whether it is on screen. */
  scrollRef: RefObject<ScrollViewInstance | null>;
};

/**
 * Opens the share sheet for a day's workout. When the user takes a screenshot
 * with the button on screen, a bubble points out that it is there.
 */
export default function ShareWorkoutButton({
  onPress,
  scrollRef,
}: ShareWorkoutButtonProps) {
  // An object, so that every screenshot restarts the timer below.
  const [bubble, setBubble] = useState<{ placement: BubblePlacement } | null>(
    null,
  );
  const buttonRef = useRef<ViewInstance>(null);
  const navigation = useNavigation();
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isLoading = useSkeletonBlock() !== null;

  // On iOS the page continues behind the tab bar, which the inset includes.
  const coveredBottom = Platform.OS === "ios" ? insets.bottom : 0;
  const bubbleSpace = BUBBLE_SPACE * fontScale;

  useEffect(() => {
    if (isLoading) return;

    return onScreenshot(() => {
      if (!navigation.isFocused() || isAnySheetOpen()) return;

      scrollRef.current?.measureInWindow((_x, pageTop, _width, pageHeight) => {
        buttonRef.current?.measureInWindow((_bx, top, _bWidth, height) => {
          const placement = bubblePlacement(
            { top, bottom: top + height },
            { top: pageTop, bottom: pageTop + pageHeight - coveredBottom },
            bubbleSpace,
          );
          setBubble(placement && { placement });
        });
      });
    });
  }, [isLoading, navigation, scrollRef, coveredBottom, bubbleSpace]);

  useEffect(() => {
    if (!bubble) return;

    AccessibilityInfo.announceForAccessibility(
      "You can share your workout as a card.",
    );
    const timer = setTimeout(() => setBubble(null), BUBBLE_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [bubble]);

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
        <ShareBubble placement={bubble.placement} onPress={handlePress} />
      )}
    </View>
  );
}
