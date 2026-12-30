import { SkeletonMode, SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Between the status bar and the header. */
const TOP_GAP = 7;
/** Where the content disappears above the button. */
const FADE_HEIGHT = 28;
const ACTION_HEIGHT = 56;
/** Between the end of the content and the fade. */
const CONTENT_END_GAP = 18;
/** Below the button on a phone without a home indicator. */
const MIN_BOTTOM_GAP = 16;

const isIos = Platform.OS === "ios";

export interface FormLayoutProps {
  /** Scrolls with the content, and still takes touches while it loads. */
  header: React.ReactNode;
  /** The button that stays at the bottom, if there is something to save. */
  action?: React.ReactNode;
  /** Draws the content and the button as a skeleton. */
  isLoading?: boolean;
  scrollRef?: React.Ref<ScrollViewInstance>;
  /** The content got another height, such as while something slides open. */
  onContentSizeChange?: () => void;
  children: React.ReactNode;
}

function FixedAction({
  bottomGap,
  isLoading,
  children,
}: {
  bottomGap: number;
  isLoading: boolean;
  children: React.ReactNode;
}) {
  const theme = useColorScheme() ?? "light";
  const page = Colors[theme].background;

  return (
    <View className="absolute left-0 right-0 bottom-0" pointerEvents="box-none">
      <LinearGradient
        colors={[`${page}00`, page]}
        style={{ height: FADE_HEIGHT }}
        pointerEvents="none"
      />
      <View
        testID="form-page-action"
        className="px-[24px]"
        style={{ backgroundColor: page, paddingBottom: bottomGap }}
        accessibilityElementsHidden={isLoading}
        importantForAccessibility={isLoading ? "no-hide-descendants" : "auto"}
      >
        <SkeletonMode loading={isLoading}>{children}</SkeletonMode>
      </View>
    </View>
  );
}

/**
 * A form below its own header, that scrolls under a button fixed to the bottom
 * and keeps the field being typed in above the keyboard. The keyboard covers
 * the button. For a page, use FormPage.
 */
export default function FormLayout({
  header,
  action,
  isLoading = false,
  scrollRef,
  onContentSizeChange,
  children,
}: FormLayoutProps) {
  const theme = useColorScheme() ?? "light";
  const insets = useSafeAreaInsets();
  const bottomGap = Math.max(insets.bottom, MIN_BOTTOM_GAP);
  const actionRoom = action ? FADE_HEIGHT + ACTION_HEIGHT : 0;

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: Colors[theme].background }}
    >
      {/* iOS scrolls to the field by itself, below. Android needs a shorter
          page for that. A style, not flex-1: that class sets flexGrow, which
          the "flex: 0" for the open keyboard would not undo. */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="height"
        enabled={!isIos}
      >
        <ScrollView
          testID="form-page-scroll"
          ref={scrollRef}
          onContentSizeChange={onContentSizeChange}
          className="flex-1"
          contentContainerClassName="grow px-[24px]"
          contentContainerStyle={{
            paddingTop: insets.top + TOP_GAP,
            paddingBottom: CONTENT_END_GAP + actionRoom + bottomGap,
          }}
          automaticallyAdjustKeyboardInsets={isIos}
          keyboardShouldPersistTaps="handled"
          // A number keyboard has no key to close it on iOS.
          keyboardDismissMode={isIos ? "interactive" : "none"}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          {header}
          <SkeletonScope loading={isLoading}>{children}</SkeletonScope>
        </ScrollView>
      </KeyboardAvoidingView>
      {action && (
        <FixedAction bottomGap={bottomGap} isLoading={isLoading}>
          {action}
        </FixedAction>
      )}
    </View>
  );
}
