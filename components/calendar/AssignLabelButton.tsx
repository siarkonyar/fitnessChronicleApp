import { LabelFace } from "@/components/cards/LabelFace";
import { CalendarIcon } from "@/components/ui/CalendarIcon";
import { Feather } from "@/components/ui/Icons";
import { useRowSurface } from "@/components/ui/rowSurface";
import { useIsSkeleton } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { SavedLabel } from "@/hooks/useLabelRows";
import { getCalendarPage } from "@/lib/dateUtils";
import React from "react";
import { Pressable } from "react-native";

export interface AssignLabelButtonProps {
  /** The date's label, or null while it has none. */
  label: SavedLabel | null;
  /** YYYY-MM-DD, shown while there is no label. */
  date: string;
  /** What the button says while there is no label. */
  text: string;
  /** Sits on a card instead of the page. */
  onCard?: boolean;
  onPress: () => void;
}

function Unassigned({
  date,
  text,
  onCard,
}: Pick<AssignLabelButtonProps, "date" | "text" | "onCard">) {
  const theme = useColorScheme() ?? "light";
  const { month, day } = getCalendarPage(date);

  return (
    <>
      <CalendarIcon top={month} number={day} on={onCard ? "row" : "card"} />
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

/** Asks for a date's label, and becomes that label once it has one. */
export default function AssignLabelButton({
  label,
  date,
  text,
  onCard = false,
  onPress,
}: AssignLabelButtonProps) {
  const isSkeleton = useIsSkeleton();
  const surface = useRowSurface(onCard);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ? `${label.description}, change label` : text}
      disabled={isSkeleton}
      onPress={onPress}
      className={`w-full min-h-[64px] flex-row items-center rounded-[22px] pl-[10px] active:opacity-70 ${label ? "py-[10px] pr-[14px]" : "gap-[14px] pr-[16px]"}`}
      style={{ backgroundColor: surface }}
    >
      {label ? (
        <LabelFace label={label} />
      ) : (
        <Unassigned date={date} text={text} onCard={onCard} />
      )}
    </Pressable>
  );
}
