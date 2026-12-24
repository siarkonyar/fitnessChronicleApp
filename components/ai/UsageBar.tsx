import { ThemedText } from "@/components/ThemedText";
import { SkeletonScope, useSkeletonBlock } from "@/components/ui/SkeletonScope";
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
 * Monthly AI allowance, as a grey track with a highlight fill on top.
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

function Bar({ percentUsed }: { percentUsed: number }) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();

  return (
    <View
      className="flex-row items-center gap-3 px-4 py-2"
      style={{ backgroundColor: Colors[theme].background }}
    >
      {/* The grey track. overflow-hidden is what clips the fill's square
          corners to the track's rounded ones. */}
      <View
        className="h-2 flex-1 overflow-hidden rounded-full"
        style={[{ backgroundColor: Colors[theme].inputBackground }, block]}
      >
        <View
          className="h-full rounded-full"
          style={[
            {
              width: `${percentUsed}%`,
              backgroundColor: Colors[theme].highlight,
            },
            block,
          ]}
        />
      </View>

      <ThemedText type="label" className="text-xs">
        {percentUsed}%
      </ThemedText>
    </View>
  );
}
