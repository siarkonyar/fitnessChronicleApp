import LabelList from "@/components/lists/LabelList";
import { AddRow } from "@/components/ui/AddRow";
import { OrangeSheet } from "@/components/ui/OrangeSheet";
import { SLIDE_MS } from "@/components/ui/SlideOpen";
import { useLabelEditing } from "@/hooks/useLabelEditing";
import type { SavedLabel } from "@/hooks/useLabelRows";
import { labelsQuery } from "@/lib/queries/label";
import type {
  BottomSheetModal,
  BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useRef } from "react";

/** With more labels than this, "Add label" stays at the bottom of the sheet. */
const MAX_SHORT_LIST = 7;
/** Leaves the slide a few frames to finish, so the end is where it stays. */
const SCROLL_DELAY_MS = SLIDE_MS + 60;

export interface ChooseLabelSheetProps {
  ref?: React.Ref<BottomSheetModal>;
  title: string;
  /** In front of the title, such as a CalendarIcon on "head". */
  icon: React.ReactNode;
  /** After the title, such as a HeadPill. Hidden while an editor is open. */
  headRight?: React.ReactNode;
  chosenId?: string;
  /** The choice is being saved, so the sheet takes no other. */
  isSaving?: boolean;
  /** The caller closes the sheet. */
  onChoose: (label: SavedLabel) => void;
}

/** A sheet to choose one of the user's labels, and to add or edit them. */
export default function ChooseLabelSheet({
  ref,
  title,
  icon,
  headRight,
  chosenId,
  isSaving = false,
  onChoose,
}: ChooseLabelSheetProps) {
  const editing = useLabelEditing();
  // Only follows the cache: the list loads the labels once the sheet opens.
  const { data: labels } = useQuery({ ...labelsQuery(), enabled: false });
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const { isAdding } = editing;
  const isLong = (labels?.length ?? 0) > MAX_SHORT_LIST;
  const isEditorOpen = isAdding || editing.openId !== null;

  // The form for a new label is at the end of the list.
  useEffect(() => {
    if (!isAdding) return;
    const timer = setTimeout(
      () => scrollRef.current?.scrollToEnd({ animated: true }),
      SCROLL_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [isAdding]);

  return (
    <OrangeSheet
      ref={ref}
      title={title}
      icon={icon}
      headRight={isEditorOpen ? null : headRight}
      scrollRef={scrollRef}
      onDismiss={editing.reset}
      footer={
        isLong && !isAdding ? (
          <AddRow
            label="Add label"
            isInset
            disabled={isSaving}
            onPress={editing.openNew}
          />
        ) : null
      }
    >
      <LabelList
        editing={editing}
        chosenId={chosenId}
        isSaving={isSaving}
        onChoose={onChoose}
        hasAddRow={!isLong}
      />
    </OrangeSheet>
  );
}
