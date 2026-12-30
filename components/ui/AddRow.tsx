import { Feather } from "@/components/ui/Icons";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { Pressable, View } from "react-native";

export interface AddRowProps {
  label: string;
  onPress: () => void;
  /** Lines up with rows that have a symbol, such as labels. */
  isInset?: boolean;
  disabled?: boolean;
}

/** The last row of a list: a plus in a circle and what it adds. */
export function AddRow({
  label,
  onPress,
  isInset = false,
  disabled = false,
}: AddRowProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const { highlight, text } = Colors[theme];

  return (
    <Pressable
      accessibilityRole="button"
      // Without it, the plus is read as part of the name.
      accessibilityLabel={label}
      disabled={disabled || block !== null}
      onPress={onPress}
      className={`h-[64px] flex-row items-center active:opacity-70 ${isInset ? "px-[14px]" : ""}`}
    >
      <View className={isInset ? "w-[48px]" : "w-[52px]"}>
        <View
          className="w-[32px] h-[32px] rounded-[16px] items-center justify-center"
          style={[{ backgroundColor: `${highlight}1F` }, block]}
        >
          <Feather name="plus" size={20} color={highlight} />
        </View>
      </View>
      <SkeletonText
        className="text-base font-semibold"
        style={{ color: text }}
      >
        {label}
      </SkeletonText>
    </Pressable>
  );
}
