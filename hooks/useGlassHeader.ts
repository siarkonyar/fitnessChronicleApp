import { useState } from "react";
import { Platform, type ScrollViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A header with one title, below the status bar, at the normal text size. */
const ONE_TITLE_HEIGHT = 55;

interface GlassHeaderOptions {
  /** What covers the end of the scroll view on iOS: by default the tab bar. */
  bottomInset?: number;
}

export interface GlassHeaderRoom {
  /** How much of the page's top the header covers. */
  height: number;
  /** For GlassPage. */
  onHeightChange: (height: number) => void;
  /** For the page's scroll view. Its content adds `height` as top padding. */
  scrollProps: Pick<
    ScrollViewProps,
    | "contentInsetAdjustmentBehavior"
    | "contentInset"
    | "automaticallyAdjustsScrollIndicatorInsets"
    | "scrollIndicatorInsets"
  >;
}

/**
 * Keeps a page's content clear of its glass header.
 *
 * GlassHeader measures itself before anything is drawn, so the first value is
 * only a stand-in that should never be seen.
 */
export function useGlassHeader({
  bottomInset,
}: GlassHeaderOptions = {}): GlassHeaderRoom {
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(insets.top + ONE_TITLE_HEIGHT);
  const bottom = bottomInset ?? insets.bottom;

  return {
    height,
    onHeightChange: setHeight,
    // Not the automatic insets: the system would add the status bar to the
    // room for the header, and scrollTo ignores them, so 0 would not be the top.
    scrollProps:
      Platform.OS === "ios"
        ? {
            contentInsetAdjustmentBehavior: "never",
            contentInset: { bottom },
            automaticallyAdjustsScrollIndicatorInsets: false,
            scrollIndicatorInsets: { top: height, bottom },
          }
        : {},
  };
}
