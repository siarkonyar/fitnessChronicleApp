import { Feather, type FeatherIconName } from "@/components/ui/Icons";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import React from "react";
import { Pressable, type PressableProps, type ViewStyle } from "react-native";

export type RoundedButtonProps = Omit<PressableProps, "children"> & {
  icon: FeatherIconName;
  onPress?: (id: string) => void;
};

/** An orange circle with an icon, for Share and Send. Other icons: IconButton. */
export function RoundedButton({
  style,
  icon,
  onPress,
  disabled = false,
  ...rest
}: RoundedButtonProps) {
  const block = useSkeletonBlock();

  return (
    <Pressable
      onPress={onPress}
      // The scope blocks touches; this also stops a hardware keyboard.
      disabled={disabled || block !== null}
      style={[
        { backgroundColor: Colors.light.highlight },
        style as ViewStyle,
        block,
      ]}
      className="items-center justify-center p-2 rounded-full ml-1 active:opacity-70"
      {...rest}
    >
      <Feather name={icon} size={20} color={Colors.light.cardBackground} />
    </Pressable>
  );
}
