import ProgramDayPanel from "@/components/cards/ProgramDayPanel";
import { HeadPill } from "@/components/ui/HeadPill";
import { OrangeSheet } from "@/components/ui/OrangeSheet";
import { useKeepInView, type KeepInView } from "@/hooks/useKeepInView";
import type { ProgramSchema } from "@/types/types";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import React, { useRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import type { z } from "zod";

type Program = z.infer<typeof ProgramSchema>;

/**
 * A current day with more days than this above it is scrolled to when the
 * sheet opens. Before that it is in view, and so are the days above it.
 */
const MAX_DAYS_ABOVE = 2;

interface ProgramDaysProps {
  days: Program["days"];
  currentDay?: number;
  keepInView: KeepInView["keep"];
}

/** The days, of which one can be open: the current one at first. */
function ProgramDays({ days, currentDay, keepInView }: ProgramDaysProps) {
  const [openDay, setOpenDay] = useState(currentDay ?? null);
  const [isTapped, setIsTapped] = useState(false);

  const toggle = (index: number) => {
    setIsTapped(true);
    setOpenDay(openDay === index ? null : index);
  };

  return days.map((day, index) => (
    <ProgramDayPanel
      key={index}
      index={index}
      day={day}
      isCurrent={index === currentDay}
      isOpen={index === openDay && !day.isRestDay}
      onToggle={() => toggle(index)}
      onOpen={(view) =>
        isTapped || index > MAX_DAYS_ABOVE
          ? keepInView(view, { now: true })
          : undefined
      }
    />
  ));
}

export interface ProgramDetailsModalProps {
  ref?: React.Ref<BottomSheetModal>;
  program: Program;
  /** The index of the day the user is on, if they follow this program. */
  currentDay?: number;
  /** Without it there is no Edit button, as for a program not saved yet. */
  onEdit?: () => void;
}

/** What is in a program: each day with its exercises, sets and reps. */
export default function ProgramDetailsModal({
  ref,
  program,
  currentDay,
  onEdit,
}: ProgramDetailsModalProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { keep, onLayout, onSheetChange } = useKeepInView(scrollRef, {
    isInSheet: true,
  });

  return (
    <OrangeSheet
      ref={ref}
      title={program.name}
      headRight={onEdit && <HeadPill onPress={onEdit}>Edit</HeadPill>}
      scrollRef={scrollRef}
      onPanelLayout={onLayout}
      onChange={onSheetChange}
      // This sheet is opened from inside another sheet (ChooseProgram). The
      // default "switch" behaviour minimizes that parent, which can unmount it
      // and take this sheet's portal down with it. "push" leaves it untouched.
      stackBehavior="push"
    >
      {/* Mounted anew each time the sheet opens, so it always starts afresh. */}
      <ProgramDays
        days={program.days}
        currentDay={currentDay}
        keepInView={keep}
      />
    </OrangeSheet>
  );
}
