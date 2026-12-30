import { useHairlineColor } from "@/components/exercise/useHairlineColor";
import ThemedBottomSheetModal, {
  type ThemedBottomSheetModalProps,
} from "@/components/ThemedBottomSheetModal";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { SHEET_MAX_HEIGHT_RATIO } from "@/constants/BottomSheetTheme";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useSheetSlot } from "@/hooks/useSheetSlot";
import {
  BottomSheetFooter,
  BottomSheetScrollView,
  type BottomSheetFooterProps,
  type BottomSheetModal,
  type BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import React, { useCallback, useRef, useState } from "react";
import {
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CORNER_RADIUS = 32;
/** Space under the content on a phone without a home indicator. */
const MIN_BOTTOM_PADDING = 16;

type SheetProps = Omit<
  ThemedBottomSheetModalProps,
  | "handleComponent"
  | "footerComponent"
  | "backgroundStyle"
  | "maxDynamicContentSize"
>;

export interface OrangeSheetProps extends SheetProps {
  ref?: React.Ref<BottomSheetModal>;
  title: string;
  /** In front of the title, about 50 pixels high. */
  icon?: React.ReactNode;
  /** After the title, such as a 44 pixel high pill. */
  headRight?: React.ReactNode;
  /** The panel's content. It scrolls once the sheet has its full height. */
  children: React.ReactNode;
  /** Stays at the bottom of the panel while the content scrolls. */
  footer?: React.ReactNode;
  /** Scrolls the panel, for content that opens below what is in view. */
  scrollRef?: React.Ref<BottomSheetScrollViewMethods>;
  /** The panel got another height, such as when the keyboard opens. */
  onPanelLayout?: (event: LayoutChangeEvent) => void;
  /** The full height. Defaults to that of every sheet in the app. */
  maxDynamicContentSize?: number;
}

interface HeadProps {
  title: string;
  icon: React.ReactNode;
  right: React.ReactNode;
  onHeight: (height: number) => void;
}

function Head({ title, icon, right, onHeight }: HeadProps) {
  // The head is orange in both themes, so what is on it is too.
  const white = Colors.light.cardBackground;

  return (
    <View
      testID="sheet-head"
      className="pt-[12px]"
      onLayout={({ nativeEvent }) => onHeight(nativeEvent.layout.height)}
    >
      <View
        className="w-[36px] h-[4px] mb-[8px] self-center rounded-[2px]"
        style={{ backgroundColor: `${white}8C` }}
      />
      <View
        className={`min-h-[72px] flex-row items-center gap-[10px] pt-[4px] pr-[16px] pb-[18px] ${icon ? "pl-[20px]" : "pl-[24px]"}`}
      >
        {icon}
        <SkeletonText
          accessibilityRole="header"
          className="flex-1 text-[22px] leading-[28px] font-bold tracking-[-0.66px]"
          style={{ color: white }}
        >
          {title}
        </SkeletonText>
        {right}
      </View>
    </View>
  );
}

/**
 * Whether the content is too long for the sheet, from what was laid out. Kept
 * as one flag, so content that slides open does not render the sheet on every
 * frame.
 */
function useOverflow(maxHeight: number) {
  const [isOverflowing, setIsOverflowing] = useState(false);
  const heights = useRef({ head: 0, content: 0 });

  const measure = (part: "head" | "content", height: number) => {
    heights.current = { ...heights.current, [part]: height };
    const { head, content } = heights.current;
    setIsOverflowing(head + content > maxHeight);
  };

  return { isOverflowing, measure };
}

/**
 * A bottom sheet with an orange head on a page-coloured panel.
 *
 * The head and the footer stay in place and the panel scrolls between them.
 * The sheet is as high as its content, and follows it when that grows. Pass
 * `stackBehavior="push"` to open it above another sheet.
 */
export function OrangeSheet({
  ref,
  title,
  icon,
  headRight,
  children,
  footer,
  scrollRef,
  onPanelLayout,
  maxDynamicContentSize,
  ...sheetProps
}: OrangeSheetProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];
  const line = useHairlineColor();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const maxHeight =
    maxDynamicContentSize ?? window.height * SHEET_MAX_HEIGHT_RATIO;
  const { isOverflowing, measure } = useOverflow(maxHeight);
  const [footerHeight, setFooterHeight] = useState(0);
  const bottomPadding = Math.max(insets.bottom, MIN_BOTTOM_PADDING);

  const HeadSlot = useSheetSlot(
    <Head
      title={title}
      icon={icon}
      right={headRight}
      onHeight={(height) => measure("head", height)}
    />,
  );
  const FooterSlot = useSheetSlot(
    footer ? (
      <View
        testID="sheet-footer"
        className="px-[16px] border-t"
        style={{
          paddingBottom: bottomPadding,
          backgroundColor: palette.background,
          borderTopColor: isOverflowing ? line : palette.transparent,
        }}
        onLayout={({ nativeEvent }) =>
          setFooterHeight(nativeEvent.layout.height)
        }
      >
        {footer}
      </View>
    ) : null,
  );
  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props}>
        <FooterSlot />
      </BottomSheetFooter>
    ),
    [FooterSlot],
  );

  return (
    <ThemedBottomSheetModal
      ref={ref}
      // Otherwise a screen reader sees the whole sheet as one element.
      accessible={false}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      {...sheetProps}
      maxDynamicContentSize={maxHeight}
      backgroundStyle={{
        backgroundColor: palette.highlight,
        borderTopLeftRadius: CORNER_RADIUS,
        borderTopRightRadius: CORNER_RADIUS,
        borderTopWidth: 0,
      }}
      handleComponent={HeadSlot}
      footerComponent={renderFooter}
    >
      {/* The sheet leaves a strip below the panel, seen when it is pulled up
          or a keyboard moves. This keeps it from being orange. */}
      <View
        className="absolute left-0 right-0 bottom-0 top-[32px]"
        style={{ backgroundColor: palette.background }}
      />
      <View
        className="flex-1 rounded-t-[32px] overflow-hidden"
        style={{ backgroundColor: palette.background }}
      >
        <BottomSheetScrollView
          ref={scrollRef}
          onLayout={onPanelLayout}
          testID="sheet-scroll"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={(_width: number, height: number) =>
            measure("content", height)
          }
          contentContainerStyle={{
            paddingTop: 16,
            paddingHorizontal: 16,
            paddingBottom: footer ? footerHeight : bottomPadding,
          }}
        >
          {children}
        </BottomSheetScrollView>
      </View>
    </ThemedBottomSheetModal>
  );
}
