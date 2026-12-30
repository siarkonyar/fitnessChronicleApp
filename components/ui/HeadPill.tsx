import { Feather } from "@/components/ui/Icons";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import React from "react";
import { Pressable, type PressableProps } from "react-native";

export interface HeadPillProps extends Omit<PressableProps, "children"> {
  children: string;
  /** For a pill that is a choice: whether it is chosen. */
  isChecked?: boolean;
}

/** A white button for an orange head, the same in both themes. */
export function HeadPill({
  children,
  isChecked,
  disabled,
  ...rest
}: HeadPillProps) {
  return (
    <Pressable
      accessibilityRole="button"
      // Otherwise the check's glyph would be read out with it.
      accessibilityLabel={children}
      accessibilityState={
        isChecked === undefined ? undefined : { selected: isChecked }
      }
      disabled={disabled}
      className={`h-[44px] px-[16px] flex-row gap-[6px] items-center justify-center rounded-[22px] active:opacity-70 ${disabled ? "opacity-50" : ""}`}
      style={{ backgroundColor: Colors.light.cardBackground }}
      {...rest}
    >
      {isChecked && (
        <Feather name="check" size={20} color={Colors.light.highlight} />
      )}
      <SkeletonText
        className="text-base font-semibold"
        style={{ color: Colors.light.text }}
      >
        {children}
      </SkeletonText>
    </Pressable>
  );
}
