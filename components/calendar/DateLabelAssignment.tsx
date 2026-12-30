import AssignLabelButton from "@/components/calendar/AssignLabelButton";
import ChooseLabelSheet from "@/components/lists/ChooseLabelSheet";
import { CalendarIcon } from "@/components/ui/CalendarIcon";
import { HeadPill } from "@/components/ui/HeadPill";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { useDateLabel } from "@/hooks/useDateLabel";
import type { SavedLabel } from "@/hooks/useLabelRows";
import { getCalendarPage } from "@/lib/dateUtils";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import React, { useRef } from "react";

interface DateLabelAssignmentProps {
  /** What the button says while the date has no label. */
  buttonText: string;
  /** YYYY-MM-DD */
  selectedDate: string;
  /** Sits on a card instead of the page. */
  onCard?: boolean;
  /** Centres the button once it shows a label. */
  isCentered?: boolean;
}

/** The label of one date: a button that shows it, and a sheet to change it. */
export default function DateLabelAssignment({
  buttonText,
  selectedDate,
  onCard = false,
  isCentered = false,
}: DateLabelAssignmentProps) {
  const sheet = useRef<BottomSheetModal>(null);
  const { label, isLoading, isSaving, assign, remove } =
    useDateLabel(selectedDate);
  const { weekday, month, day } = getCalendarPage(selectedDate);

  const closeSheet = () => sheet.current?.dismiss();

  const handleChoose = (chosen: SavedLabel) => {
    if (chosen.id === label?.id) closeSheet();
    else assign(chosen, closeSheet);
  };

  return (
    <>
      <SkeletonScope loading={isLoading} className="w-full">
        <AssignLabelButton
          label={label}
          icon={
            <CalendarIcon
              top={month}
              number={day}
              on={onCard ? "row" : "card"}
            />
          }
          text={buttonText}
          onCard={onCard}
          isCentered={isCentered}
          onPress={() => sheet.current?.present()}
        />
      </SkeletonScope>

      <ChooseLabelSheet
        ref={sheet}
        title={`${weekday}’s label`}
        icon={<CalendarIcon top={month} number={day} on="head" />}
        headRight={
          label && (
            <HeadPill disabled={isSaving} onPress={() => remove(closeSheet)}>
              Remove
            </HeadPill>
          )
        }
        chosenId={label?.id}
        isSaving={isSaving}
        onChoose={handleChoose}
      />
    </>
  );
}
