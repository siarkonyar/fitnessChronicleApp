import { SkeletonScope, useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { SAMPLE_USAGE_PERCENT } from "@/constants/skeletonSamples";
import React from "react";
import { View } from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";

interface UsageBarProps {
  /** 0-100, or null when the server hasn't told us yet. */
  percentUsed: number | null;
  /** The first answer is on its way, so hold the bar's place. */
  isLoading: boolean;
}

/**
 * Monthly AI allowance, as a grey track with a highlight fill on top. It is the
 * second row of the coach's header.
 *
 * Shows a skeleton while the first figure loads and nothing if none arrives —
 * a bar that defaulted to 0% would read as "you've used none", which is a
 * different claim from "we don't know yet".
 */
export default function UsageBar({ percentUsed, isLoading }: UsageBarProps) {
  const isWaiting = isLoading && percentUsed === null;

  if (percentUsed === null && !isWaiting) return null;

  return (
    <SkeletonScope loading={isWaiting}>
      <Bar percentUsed={percentUsed ?? SAMPLE_USAGE_PERCENT} />
    </SkeletonScope>
  );
}

/** Hex alpha suffixes for the track, a faint shade of the text colour. */
const TRACK_ALPHA = { light: "1A", dark: "24" } as const;

function Bar({ percentUsed }: { percentUsed: number }) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const { highlight, mutedText, text } = Colors[theme];

  return (
    <View className="flex-row items-center gap-[12px] pt-[8px]">
      {/* overflow-hidden is what clips the fill's square corners to the
          track's rounded ones. */}
      <View
        className="h-[6px] flex-1 overflow-hidden rounded-[3px]"
        style={[{ backgroundColor: `${text}${TRACK_ALPHA[theme]}` }, block]}
      >
        <View
          className="h-full rounded-[3px]"
          style={[
            { width: `${percentUsed}%`, backgroundColor: highlight },
            block,
          ]}
        />
      </View>

      <SkeletonText
        className="font-sans text-[13px] leading-[16px] font-semibold"
        style={{ color: mutedText }}
      >
        {percentUsed}%
      </SkeletonText>
    </View>
  );
}
