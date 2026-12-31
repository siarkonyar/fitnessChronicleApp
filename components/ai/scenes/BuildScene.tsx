import { bandColor } from "@/components/cards/ProgramDayTile";
import { DAYS_PER_ROW } from "@/components/cards/ProgramDayTiles";
import { paperColor } from "@/components/ui/rowSurface";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React, { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

const BUILD_MS = 1800;
/** The part of that time in which one day falls into place. */
const DROP_SHARE = 0.2;
/** The days have all landed by then, and stay for a moment. */
const LANDED_AT = 0.8;
const FALL = 26;

function Day({ index, build }: { index: number; build: SharedValue<number> }) {
  const theme = useColorScheme() ?? "light";

  const style = useAnimatedStyle(() => {
    const start = (index / DAYS_PER_ROW) * (LANDED_AT - DROP_SHARE);
    const input = [start, start + DROP_SHARE * 0.7, start + DROP_SHARE];
    return {
      opacity:
        interpolate(build.get(), input, [0.25, 1, 1], "clamp") *
        interpolate(build.get(), [0.94, 1], [1, 0.25], "clamp"),
      transform: [
        { translateY: interpolate(build.get(), input, [-FALL, 3, 0], "clamp") },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        { flex: 1, height: 53, borderRadius: 10, overflow: "hidden" },
        { backgroundColor: paperColor(theme) },
        style,
      ]}
    >
      <View className="h-[17px]" style={{ backgroundColor: bandColor(theme) }}>
        <Text
          className="text-[11px] leading-[17px] font-bold text-center"
          style={{ color: Colors.light.cardBackground }}
          maxFontSizeMultiplier={1}
        >
          {index + 1}
        </Text>
      </View>
    </Animated.View>
  );
}

/** A program card whose days fall into place while the coach builds it. */
export function BuildScene() {
  const theme = useColorScheme() ?? "light";
  const white = Colors.light.cardBackground;
  const build = useSharedValue(0);

  useEffect(() => {
    build.set(0);
    build.set(withRepeat(withTiming(1, { duration: BUILD_MS }), -1));
  }, [build]);

  return (
    <View
      testID="build-scene"
      className="px-[2px] pb-[2px] rounded-[28px]"
      style={{ backgroundColor: Colors[theme].highlight }}
    >
      <View className="flex-row items-center gap-[10px] px-[16px] py-[15px]">
        <Text
          className="flex-1 text-[22px] leading-[28px] font-bold tracking-[-0.66px]"
          style={{ color: white }}
        >
          Building your program
        </Text>
        <ActivityIndicator size="small" color={white} />
      </View>
      <View
        className="flex-row gap-[6px] px-[12px] py-[14px] rounded-[26px] overflow-hidden"
        style={{ backgroundColor: Colors[theme].cardBackground }}
      >
        {Array.from({ length: DAYS_PER_ROW }, (_, index) => (
          <Day key={index} index={index} build={build} />
        ))}
      </View>
    </View>
  );
}
