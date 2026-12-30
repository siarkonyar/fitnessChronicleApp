import { UNITS, type UnitSwitchProps } from "@/components/exercise/UnitPill";
import { useColorScheme } from "@/hooks/useColorScheme";
import { SegmentedControl } from "@expo/ui/community/segmented-control";
import React from "react";
import { View } from "react-native";

const LABELS = UNITS.map(({ label }) => label);

/**
 * The system's segmented control, which iOS 26 draws in Liquid Glass. Only
 * load this file when the build has @expo/ui: importing it fails otherwise.
 */
export default function GlassUnitSwitch({ value, onChange }: UnitSwitchProps) {
  const theme = useColorScheme() ?? "light";

  return (
    // The size of UnitPill, which stands here while the page loads.
    <View className="w-[108px] h-[44px] justify-center">
      <SegmentedControl
        accessibilityLabel="Unit"
        appearance={theme}
        values={LABELS}
        selectedIndex={UNITS.findIndex(({ unit }) => unit === value)}
        onChange={({ nativeEvent }) => {
          const chosen = UNITS[nativeEvent.selectedSegmentIndex];
          if (chosen && chosen.unit !== value) onChange(chosen.unit);
        }}
        // Not from NativeWind, which does not reach this component.
        style={{ width: "100%" }}
      />
    </View>
  );
}
