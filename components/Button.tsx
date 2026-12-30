import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React, { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";

export type ButtonProps = Omit<PressableProps, "children"> & {
  type?: "default" | "danger" | "primary";
  textStyle?: TextStyle;
  children: ReactNode;
};

type ButtonType = NonNullable<ButtonProps["type"]>;

/** Minimum heights, so that a caller's style can still make a button smaller. */
const BOX_CLASS_NAMES: Record<ButtonType, string> = {
  primary: "min-h-[56px] rounded-[28px] py-[8px]",
  default: "min-h-[48px] rounded-[22px] py-[8px]",
  danger: "min-h-[48px] rounded-[18px] border py-[12px]",
};

const TEXT_CLASS_NAMES: Record<ButtonType, string> = {
  primary: "text-[18px] leading-[24px] font-bold tracking-[-0.18px]",
  default: "text-base font-semibold tracking-[-0.16px]",
  danger: "text-base font-semibold",
};

/** Hex alpha of the text colour that fills a primary or secondary button that is off. */
const OFF_FILL_ALPHA = { light: "0F", dark: "14" } as const;

function buttonColors(
  theme: "light" | "dark",
  type: ButtonType,
  isDisabled: boolean,
): { box: ViewStyle; text: string } {
  const colors = Colors[theme];
  const white = Colors.light.cardBackground;

  if (type === "danger") {
    return {
      box: { backgroundColor: colors.danger, borderColor: colors.danger },
      text: white,
    };
  }
  if (isDisabled) {
    return {
      box: { backgroundColor: `${colors.text}${OFF_FILL_ALPHA[theme]}` },
      text: colors.mutedText,
    };
  }
  return type === "primary"
    ? { box: { backgroundColor: colors.highlight }, text: white }
    : { box: { backgroundColor: colors.separator }, text: colors.highlight };
}

export function Button({
  style,
  type = "default",
  textStyle,
  className,
  children,
  disabled = false,
  ...rest
}: ButtonProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const isDisabled = Boolean(disabled);
  const colors = buttonColors(theme, type, isDisabled);

  return (
    <Pressable
      style={[
        colors.box,
        type === "danger" && styles.dangerShadow,
        type === "danger" && isDisabled && styles.dimmed,
        style as ViewStyle,
        block,
      ]}
      className={[
        "items-center justify-center px-[18px] active:opacity-70",
        BOX_CLASS_NAMES[type],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      // The scope blocks touches; this also stops a hardware keyboard.
      disabled={isDisabled || block !== null}
      {...rest}
    >
      <SkeletonText
        className={TEXT_CLASS_NAMES[type]}
        style={[{ color: colors.text }, textStyle]}
      >
        {children}
      </SkeletonText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dangerShadow: {
    shadowColor: Colors.light.text,
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    elevation: 4,
  },
  dimmed: {
    opacity: 0.5,
  },
});
