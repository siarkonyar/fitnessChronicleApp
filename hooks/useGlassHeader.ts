import { glassHeaderHeight, TITLE_HEIGHT } from "@/components/ui/GlassHeader";
import { useState } from "react";
import {
  Platform,
  useWindowDimensions,
  type ScrollViewProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const titleRow = (fontScale: number) => TITLE_HEIGHT * fontScale;

/** Text is laid out on whole pixels, so it can differ this much from its size. */
const ROUNDING_PX = 1;

interface GlassHeaderOptions {
  /** The height of the header's rows at this text size. By default one title. */
  rowsHeight?: (fontScale: number) => number;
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
 * The first frame uses the height worked out from the insets and the text size,
 * so the page does not jump when the header has been measured. What the
 * measurement adds, such as for a wrapped title, is kept as a correction: the
 * page then moves in the same frame as a header that gains or loses a row.
 */
export function useGlassHeader({
  rowsHeight = titleRow,
  bottomInset,
}: GlassHeaderOptions = {}): GlassHeaderRoom {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [correction, setCorrection] = useState(0);

  const expected = glassHeaderHeight(insets.top, rowsHeight(fontScale));
  const height = expected + correction;
  const bottom = bottomInset ?? insets.bottom;

  return {
    height,
    onHeightChange: (measured) => {
      if (Math.abs(measured - height) < ROUNDING_PX) return;
      setCorrection(measured - expected);
    },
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
