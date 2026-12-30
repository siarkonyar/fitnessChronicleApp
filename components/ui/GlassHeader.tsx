import MyIcon from "@/components/LogoIcon";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { BlurView, type BlurTint } from "expo-blur";
import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewInstance,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The design's 58 above the title, less the 47 of an iPhone's status bar. */
const TOP_GAP = 11;
/**
 * TalkBack reads overlapping siblings from the top one down, and the larger
 * first when they start level. Starting this far above the page, off the
 * screen, puts the header before the content behind it.
 */
const READ_FIRST_PX = 1;

/** Hex alpha suffixes for the page colour over the blur. */
const FILL_ALPHA = { light: "33", dark: "38" } as const;
/** Android's material tints less, and large text would shine through. */
const ANDROID_FILL_ALPHA = "80";
/** Without a blur the content behind would get in the way of the title. */
const FILL_ALPHA_WITHOUT_BLUR = "F2";

/** The system material that tints the least, so the fill decides the colour. */
const BLUR_TINT: Record<keyof typeof Colors, BlurTint> = {
  light: "systemUltraThinMaterialLight",
  dark: "systemUltraThinMaterialDark",
};
/**
 * About 12 points, less than the design's 20, so that shapes behind the glass
 * stay visible while text behind it does not compete with the title. On iOS the intensity is the share of the
 * material's own blur, which has a radius of 22.5. Android blurs with 4 *
 * intensity / blurReductionFactor physical pixels. A higher intensity also
 * makes its tint more opaque, so there is no reduction. It needs more blur than iOS,
 * or large text behind the header can still be read.
 */
const IOS_BLUR = { intensity: 55 };
const ANDROID_BLUR = { intensity: 25, blurReductionFactor: 1 };
/**
 * expo-blur on Android gives its view something to blur only after the first
 * render, and then forgets the radius it was given before. Only a different
 * intensity, sent once that is done, makes it use the radius at all.
 */
const ANDROID_INTENSITY_AT_FIRST = ANDROID_BLUR.intensity - 1;
const ANDROID_BLUR_SETUP_MS = 500;
/** Older Android versions would blur in software on every scrolled frame. */
const FIRST_ANDROID_WITH_BLUR = 31;

const canBlur = () =>
  Platform.OS === "ios" || Number(Platform.Version) >= FIRST_ANDROID_WITH_BLUR;

function fillAlpha(theme: keyof typeof Colors): string {
  if (!canBlur()) return FILL_ALPHA_WITHOUT_BLUR;
  return Platform.OS === "ios" ? FILL_ALPHA[theme] : ANDROID_FILL_ALPHA;
}

/** Drawn outside the header only, so it does not darken the glass. */
function shadowOf(theme: keyof typeof Colors): ViewStyle["boxShadow"] {
  const drop = { offsetX: 0, offsetY: 6, blurRadius: 20 };
  const { text } = Colors.light;

  return theme === "dark"
    ? [{ ...drop, color: `${Colors.dark.background}73` }]
    : [
        { offsetX: 0, offsetY: 1, blurRadius: 0, color: `${text}14` },
        { ...drop, color: `${text}1A` },
      ];
}

function useAndroidBlur() {
  const [isSetUp, setIsSetUp] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSetUp(true), ANDROID_BLUR_SETUP_MS);
    return () => clearTimeout(timer);
  }, []);

  return isSetUp
    ? ANDROID_BLUR
    : { ...ANDROID_BLUR, intensity: ANDROID_INTENSITY_AT_FIRST };
}

interface GlassTitleProps {
  /** With the logo, which stands for the H of Hercule. */
  hasLogo?: boolean;
  /** What a screen reader says in place of the text. */
  accessibilityLabel?: string;
  children: string;
}

/** The title of a tab. */
export function GlassTitle({
  hasLogo = false,
  accessibilityLabel,
  children,
}: GlassTitleProps) {
  const theme = useColorScheme() ?? "light";
  const color = Colors[theme].highlight;

  return (
    <View className="flex-row items-center gap-[3px]">
      {hasLogo ? <MyIcon size={32} color={color} /> : null}
      <SkeletonText
        accessibilityRole="header"
        accessibilityLabel={accessibilityLabel}
        className="shrink text-2xl leading-[32px] font-['Inter-Bold'] tracking-[-0.48px]"
        style={{ color }}
      >
        {children}
      </SkeletonText>
    </View>
  );
}

interface GlassHeaderProps {
  /** Android blurs only this view. It must not contain the header. */
  blurTarget: RefObject<ViewInstance | null>;
  /** Called with how far the header reaches down the page. */
  onHeightChange: (height: number) => void;
  children: React.ReactNode;
}

/** A header of glass, laid over the top of a page. See GlassPage. */
export function GlassHeader({
  blurTarget,
  onHeightChange,
  children,
}: GlassHeaderProps) {
  const theme = useColorScheme() ?? "light";
  const insets = useSafeAreaInsets();
  const { background, cardBackground, text } = Colors[theme];
  const headerRef = useRef<ViewInstance>(null);
  const hasBlur = canBlur();
  const androidBlur = useAndroidBlur();
  const alpha = fillAlpha(theme);

  // After every render, so that a page and its header change size in the same
  // frame. The layout event comes too late for that, but it also reports what
  // changes without a render, such as the text size.
  useLayoutEffect(() => {
    const height = headerRef.current?.getBoundingClientRect().height ?? 0;
    // Nothing is laid out yet, for example in a hidden tab.
    if (height > 0) onHeightChange(height - READ_FIRST_PX);
  });

  return (
    <View
      ref={headerRef}
      testID="glass-header"
      className="absolute left-0 right-0 px-[16px] pb-[12px]"
      style={{
        top: -READ_FIRST_PX,
        paddingTop: READ_FIRST_PX + insets.top + TOP_GAP,
        boxShadow: shadowOf(theme),
      }}
      onLayout={({ nativeEvent: { layout } }: LayoutChangeEvent) =>
        onHeightChange(layout.height - READ_FIRST_PX)
      }
    >
      {hasBlur ? (
        <BlurView
          {...(Platform.OS === "ios" ? IOS_BLUR : androidBlur)}
          blurMethod="dimezisBlurView"
          blurTarget={blurTarget}
          tint={BLUR_TINT[theme]}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        testID="glass-fill"
        pointerEvents="none"
        className="absolute inset-0"
        style={{ backgroundColor: `${background}${alpha}` }}
      />
      <View
        pointerEvents="none"
        className="absolute bottom-0 left-0 right-0 h-[1px]"
        style={{
          backgroundColor:
            theme === "dark" ? `${text}1F` : `${cardBackground}CC`,
        }}
      />
      {children}
    </View>
  );
}
