import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import React from "react";
import { Pressable, type PressableProps } from "react-native";

export interface HeadPillProps extends Omit<PressableProps, "children"> {
  children: string;
}

/** A white button for an orange head, the same in both themes. */
export function HeadPill({ children, disabled, ...rest }: HeadPillProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      className={`h-[44px] px-[16px] items-center justify-center rounded-[22px] active:opacity-70 ${disabled ? "opacity-50" : ""}`}
      style={{ backgroundColor: Colors.light.cardBackground }}
      {...rest}
    >
      <SkeletonText
        className="text-base font-semibold"
        style={{ color: Colors.light.text }}
      >
        {children}
      </SkeletonText>
    </Pressable>
  );
}
