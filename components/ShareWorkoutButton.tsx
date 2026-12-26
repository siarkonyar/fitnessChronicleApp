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
/** Height of the bubble with its tail and margin, at the normal text size. */
const BUBBLE_SPACE = 90;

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
  const [placement, setPlacement] = useState<BubblePlacement | null>(null);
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
          setPlacement(
            bubblePlacement(
              { top, bottom: top + height },
              { top: pageTop, bottom: pageTop + pageHeight - coveredBottom },
              bubbleSpace,
            ),
          );
        });
      });
    });
  }, [isLoading, navigation, scrollRef, coveredBottom, bubbleSpace]);

  useEffect(() => {
    if (!placement) return;

    AccessibilityInfo.announceForAccessibility(
      "You can share your workout as a card.",
    );
    const timer = setTimeout(() => setPlacement(null), BUBBLE_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [placement]);

  const handlePress = () => {
    setPlacement(null);
    onPress();
  };

  return (
    <View ref={buttonRef} collapsable={false}>
      <RoundedButton
        icon="upload"
        accessibilityLabel="Share workout"
        onPress={handlePress}
      />
      {placement && <ShareBubble placement={placement} onPress={handlePress} />}
    </View>
  );
}
