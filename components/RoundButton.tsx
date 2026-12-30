import { Feather, type FeatherIconName } from "@/components/ui/Icons";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import React from "react";
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";

export type RoundedButtonProps = Omit<PressableProps, "children"> & {
  type?: "default" | "blue" | "danger";
  textStyle?: TextStyle;
  icon: FeatherIconName;
  onPress?: (id: string) => void;
};

export function RoundedButton({
  style,
  type = "default",
  icon,
  textStyle,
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
        styles.baseButton,
        type === "default" && styles.defaultButton,
        type === "blue" && styles.blueButton,
        type === "danger" && styles.dangerButton,
        style as ViewStyle,
        block,
      ]}
      className="p-2 rounded-full ml-1 active:opacity-70"
      {...rest}
    >
      <Feather
        name={icon}
        size={20}
        style={[
          styles.baseText,
          type === "default" && styles.defaultText,
          type === "blue" && styles.blueText,
          type === "danger" && styles.dangerText,
          textStyle,
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  baseButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  baseText: {
    color: "#000",
  },
  defaultButton: {
    backgroundColor: Colors.light.highlight,
  },
  defaultText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  blueButton: {
    backgroundColor: `${Colors.light.accentBlue}40`,
  },
  blueText: {
    color: Colors.light.accentBlue,
    fontWeight: "600",
  },
  dangerButton: {
    backgroundColor: `${Colors.light.danger}40`,
  },
  dangerText: {
    color: Colors.light.danger,
    fontWeight: "600",
  },
});
