import { Feather, type FeatherIconName } from "@/components/ui/Icons";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { Pressable, type PressableProps } from "react-native";

export type IconButtonIcon =
  | "edit"
  | "delete"
  | "cancel"
  | "save"
  | "copy"
  | "select"
  | "selected";

export type IconButtonProps = Omit<PressableProps, "children"> & {
  icon: IconButtonIcon;
  accessibilityLabel?: string;
  /** Overrides the icon colour, e.g. white on a dark or orange head. */
  color?: string;
  /** Overrides the icon size, which is 18 or 20. The touch area stays. */
  size?: number;
};

const ICONS: Record<
  IconButtonIcon,
  { name: FeatherIconName; size: number; label: string }
> = {
  edit: { name: "edit-2", size: 18, label: "Edit" },
  delete: { name: "trash-2", size: 18, label: "Delete" },
  cancel: { name: "x", size: 20, label: "Cancel" },
  save: { name: "check", size: 20, label: "Save" },
  copy: { name: "copy", size: 18, label: "Copy" },
  select: { name: "circle", size: 18, label: "Select" },
  selected: { name: "check-circle", size: 18, label: "Selected" },
};

/** A bare icon with a 44 point touch area: no circle and no fill. */
export function IconButton({
  icon,
  accessibilityLabel,
  color,
  size,
  className,
  disabled = false,
  ...rest
}: IconButtonProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const { name, size: defaultSize, label } = ICONS[icon];
  const tone = icon === "save" ? "highlight" : "mutedText";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      className={["w-[44px] h-[44px] items-center justify-center active:opacity-70", className]
        .filter(Boolean)
        .join(" ")}
      // The scope blocks touches; this also stops a hardware keyboard.
      disabled={disabled || block !== null}
      {...rest}
    >
      <Feather
        name={name}
        size={size ?? defaultSize}
        color={color ?? Colors[theme][tone]}
      />
    </Pressable>
  );
}
