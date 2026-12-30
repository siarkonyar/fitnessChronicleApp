import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { faintFillColor } from "@/components/ui/textTints";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { WeightUnit } from "@/lib/setValues";
import React from "react";
import { Pressable, View } from "react-native";

export interface UnitSwitchProps {
  value: WeightUnit;
  onChange: (unit: WeightUnit) => void;
}

export const UNITS: readonly { unit: WeightUnit; label: string }[] = [
  { unit: "kg", label: "Kg" },
  { unit: "lbs", label: "Lbs" },
];

/** The pill's own edge makes up the rest of a 44 point touch area. */
const HIT_SLOP = { top: 2, bottom: 2 };

/** The unit switch where there is no Liquid Glass one, and its skeleton. */
export default function UnitPill({ value, onChange }: UnitSwitchProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const palette = Colors[theme];
  const track = faintFillColor(theme);
  const raised =
    theme === "dark" ? palette.inputBackground : palette.cardBackground;

  return (
    <View
      role="group"
      aria-label="Unit"
      className="flex-row p-[2px] rounded-[22px]"
      style={[{ backgroundColor: track }, block]}
    >
      {UNITS.map(({ unit, label }) => {
        const isSelected = unit === value;
        return (
          <Pressable
            key={unit}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            disabled={block !== null}
            hitSlop={HIT_SLOP}
            onPress={() => onChange(unit)}
            className="min-w-[52px] h-[40px] px-[8px] rounded-[20px] items-center justify-center"
            style={[
              { backgroundColor: isSelected ? raised : palette.transparent },
              block,
            ]}
          >
            <SkeletonText
              className="text-sm leading-[20px] font-semibold"
              style={{ color: isSelected ? palette.text : palette.mutedText }}
            >
              {label}
            </SkeletonText>
          </Pressable>
        );
      })}
    </View>
  );
}
