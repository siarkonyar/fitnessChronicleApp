import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { TouchableOpacity } from "react-native";

const OPTIONS = [
  { value: "kg", label: "Kg", corners: "rounded-l-lg" },
  { value: "lbs", label: "Lbs", corners: "rounded-r-lg" },
] as const;

interface MeasurementToggleProps {
  /** The unit in use. Neither half is filled for units other than kg and lbs. */
  value: string;
  onChange: (value: "kg" | "lbs") => void;
}

/** The Kg / Lbs switch above the sets of an exercise form. */
export default function MeasurementToggle({
  value,
  onChange,
}: MeasurementToggleProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const { highlight, background } = Colors[theme];

  return (
    <ThemedView className="flex-row space-x-2">
      {OPTIONS.map((option) => {
        const isSelected = option.value === value;

        return (
          <TouchableOpacity
            key={option.value}
            activeOpacity={1}
            onPress={() => onChange(option.value)}
            className={`flex-1 border-2 px-4 py-1.5 ${option.corners}`}
            style={[
              {
                borderColor: highlight,
                backgroundColor: isSelected ? highlight : "transparent",
              },
              block,
            ]}
          >
            <ThemedText
              className="text-center text-xs font-medium"
              style={{ color: isSelected ? background : highlight }}
            >
              {option.label}
            </ThemedText>
          </TouchableOpacity>
        );
      })}
    </ThemedView>
  );
}
