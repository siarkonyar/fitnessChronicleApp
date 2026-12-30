import LabelList from "@/components/lists/LabelList";
import { AddRow } from "@/components/ui/AddRow";
import { OrangeSheet } from "@/components/ui/OrangeSheet";
import { useKeepInView } from "@/hooks/useKeepInView";
import { useLabelEditing } from "@/hooks/useLabelEditing";
import type { SavedLabel } from "@/hooks/useLabelRows";
import { labelsQuery } from "@/lib/queries/label";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useQuery } from "@tanstack/react-query";
import React, { useRef } from "react";
import type { ScrollViewInstance } from "react-native";

/** With more labels than this, "Add label" stays at the bottom of the sheet. */
const MAX_SHORT_LIST = 7;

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
  const editing = useLabelEditing({ opensWhenEmpty: true });
  // Only follows the cache: the list loads the labels once the sheet opens.
  const { data: labels } = useQuery({ ...labelsQuery(), enabled: false });
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { keep, onLayout, onSheetChange } = useKeepInView(scrollRef, {
    isInSheet: true,
  });
  const isLong = (labels?.length ?? 0) > MAX_SHORT_LIST;
  const isEditorOpen = editing.isAdding || editing.openId !== null;
  // Over the list it would take room from an editor and its keyboard.
  const isPinned = isLong && !isEditorOpen;

  return (
    <OrangeSheet
      ref={ref}
      title={title}
      icon={icon}
      headRight={isEditorOpen ? null : headRight}
      scrollRef={scrollRef}
      onPanelLayout={onLayout}
      onChange={onSheetChange}
      onDismiss={editing.reset}
      footer={
        isPinned ? (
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
        addControl={isPinned ? "none" : "row"}
        keepInView={keep}
        onAdded={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
      />
    </OrangeSheet>
  );
}
