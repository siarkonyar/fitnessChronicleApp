import { GlassHeader, type GlassTone } from "@/components/ui/GlassHeader";
import {
  SkeletonMode,
  SkeletonScope,
  useSkeletonPulse,
} from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { BlurTargetView } from "expo-blur";
import React, { useRef } from "react";
import { Animated, View, type ViewInstance } from "react-native";

interface GlassPageProps {
  /** The rows of the header, such as a GlassTitle. */
  header: React.ReactNode;
  /** The colours of the header: which is the glass and which the title. */
  tone?: GlassTone;
  /** `onHeightChange` of useGlassHeader. */
  onHeaderHeight: (height: number) => void;
  /** The page is a skeleton, with its header, until its first load is done. */
  loading?: boolean;
  /** The page. It starts at the top of the screen, behind the header. */
  children: React.ReactNode;
}

/**
 * The header's part of the page's skeleton. Only the rows fade: iOS does not
 * blur inside a view that is partly transparent. The page's own scope
 * announces the loading.
 */
function HeaderRows({
  loading,
  children,
}: {
  loading: boolean;
  children: React.ReactNode;
}) {
  const opacity = useSkeletonPulse(loading);

  return (
    <Animated.View
      style={{ opacity }}
      pointerEvents={loading ? "none" : "auto"}
      accessibilityElementsHidden={loading}
      importantForAccessibility={loading ? "no-hide-descendants" : "auto"}
    >
      <SkeletonMode loading={loading}>{children}</SkeletonMode>
    </Animated.View>
  );
}

/**
 * A tab's page that scrolls behind a glass header. The page keeps its content
 * clear of the header with useGlassHeader.
 *
 * The header comes after the page: it is drawn over it, the page's scroll view
 * stays the first one the tab bar finds, and expo-blur can look its target up.
 */
export function GlassPage({
  header,
  tone,
  onHeaderHeight,
  loading = false,
  children,
}: GlassPageProps) {
  const theme = useColorScheme() ?? "light";
  const { background } = Colors[theme];
  const blurTarget = useRef<ViewInstance>(null);

  return (
    <View className="flex-1">
      <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
        {/* Android blurs what is in the target, not its own background. */}
        <View className="flex-1" style={{ backgroundColor: background }}>
          <SkeletonScope loading={loading} fill>
            {children}
          </SkeletonScope>
        </View>
      </BlurTargetView>
      <GlassHeader
        blurTarget={blurTarget}
        onHeightChange={onHeaderHeight}
        // A skeleton shows no accent colour.
        tone={loading ? "page" : tone}
      >
        <HeaderRows loading={loading}>{header}</HeaderRows>
      </GlassHeader>
    </View>
  );
}
