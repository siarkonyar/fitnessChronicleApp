import { LabelFace, RestDayFace } from "@/components/cards/LabelFace";
import { Feather } from "@/components/ui/Icons";
import { useRowSurface } from "@/components/ui/rowSurface";
import { useIsSkeleton } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { LabelSchema } from "@/types/types";
import React from "react";
import { Pressable } from "react-native";
import type { z } from "zod";

export interface AssignLabelButtonProps {
  /** The day's label, or null while it has none. */
  label: Pick<z.infer<typeof LabelSchema>, "label" | "description"> | null;
  /** The day is a rest day of a program, and shows that instead of a label. */
  isRestDay?: boolean;
  /** The day as a CalendarIcon, shown while there is no label. */
  icon: React.ReactNode;
  /** What the button says while there is no label. */
  text: string;
  /** Sits on a card instead of the page. */
  onCard?: boolean;
  /** Centres the button once it is only as wide as its label. */
  isCentered?: boolean;
  /** Keeps the button as wide as its container once it shows a label. */
  isFullWidth?: boolean;
  onPress: () => void;
}

function Unassigned({
  icon,
  text,
}: Pick<AssignLabelButtonProps, "icon" | "text">) {
  const theme = useColorScheme() ?? "light";

  return (
    <>
      {icon}
      <SkeletonText
        className="flex-1 text-lg leading-[24px] font-semibold tracking-[-0.36px]"
        style={{ color: Colors[theme].text }}
      >
        {text}
      </SkeletonText>
      <Feather name="chevron-down" size={24} color={Colors[theme].highlight} />
    </>
  );
}

/**
 * Asks for a day's label, and becomes that label once it has one: only as wide
 * as the label, unless `isFullWidth`.
 */
export default function AssignLabelButton({
  label,
  isRestDay = false,
  icon,
  text,
  onCard = false,
  isCentered = false,
  isFullWidth = false,
  onPress,
}: AssignLabelButtonProps) {
  const isSkeleton = useIsSkeleton();
  const surface = useRowSurface(onCard);
  const isChosen = isRestDay || label !== null;
  const side = isCentered ? "self-center" : "self-start";
  const chosenWidth = isFullWidth ? "w-full" : `${side} max-w-full`;

  let face = <Unassigned icon={icon} text={text} />;
  let says = text;
  if (isRestDay) {
    face = <RestDayFace />;
    says = "Rest day, change label";
  } else if (label) {
    face = <LabelFace label={label} fitsContent={!isFullWidth} />;
    says = `${label.description}, change label`;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={says}
      disabled={isSkeleton}
      onPress={onPress}
      className={`min-h-[64px] flex-row items-center rounded-[22px] pl-[10px] active:opacity-70 ${isChosen ? `${chosenWidth} py-[10px] pr-[18px]` : "w-full gap-[14px] pr-[16px]"}`}
      style={{ backgroundColor: surface }}
    >
      {face}
    </Pressable>
  );
}
