import LabelCard, { type LabelCardProps } from "@/components/cards/LabelCard";
import LabelEditor from "@/components/cards/LabelEditor";
import { AddRow } from "@/components/ui/AddRow";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { SlideOpen } from "@/components/ui/SlideOpen";
import { SAMPLE_LABELS } from "@/constants/skeletonSamples";
import { useInsideBottomSheet } from "@/context/InsideBottomSheetContext";
import type { LabelEditing } from "@/hooks/useLabelEditing";
import { useLabelRows, type SavedLabel } from "@/hooks/useLabelRows";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { labelsQuery } from "@/lib/queries/label";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect } from "react";

const NO_LABELS: SavedLabel[] = [];

export interface LabelListProps extends Pick<
  LabelCardProps,
  "isSaving" | "onCard"
> {
  /** Which editor is open, from useLabelEditing. */
  editing: LabelEditing;
  chosenId?: string;
  /** Without it the labels can only be edited. */
  onChoose?: (label: SavedLabel) => void;
  /** Off when "Add label" is elsewhere, such as in a sheet's footer. */
  hasAddRow?: boolean;
}

/** The user's labels, each with an editor that opens in its place. */
export default function LabelList({
  editing,
  chosenId,
  onChoose,
  hasAddRow = true,
  isSaving = false,
  onCard = false,
}: LabelListProps) {
  const isInsideSheet = useInsideBottomSheet();
  const { handleQueryError } = useServerErrorHandler();
  const { data = NO_LABELS, isLoading, error } = useQuery(labelsQuery());
  const { rows, dropRow } = useLabelRows(
    isLoading ? SAMPLE_LABELS : data,
    editing.openId,
  );

  useEffect(() => {
    if (error) {
      handleQueryError(error);
    }
  }, [error, handleQueryError]);

  return (
    <SkeletonScope loading={isLoading}>
      {rows.map(({ label, isOpen, isNew, isLeaving }) => (
        <SlideOpen
          key={label.id}
          open={!isLeaving}
          appear={isNew}
          onClosed={() => dropRow(label.id)}
        >
          <SlideOpen open={!isOpen}>
            <LabelCard
              label={label}
              isChosen={label.id === chosenId}
              isSaving={isSaving}
              onCard={onCard}
              onPress={onChoose && (() => onChoose(label))}
              onEdit={() => editing.openLabel(label.id)}
            />
          </SlideOpen>
          <LabelEditor
            isOpen={isOpen}
            label={label}
            onClose={() => editing.closeLabel(label.id)}
          />
        </SlideOpen>
      ))}
      <LabelEditor
        // Without labels the form is there from the start, not sliding in.
        key={isLoading ? "loading" : "loaded"}
        isOpen={editing.isAdding}
        // A page must not bring up the keyboard by itself.
        hasAutoFocus={isInsideSheet || !editing.isAutoOpened}
        onClose={editing.closeNew}
      />
      <SlideOpen open={hasAddRow && !editing.isAdding}>
        <AddRow
          label="Add label"
          isInset
          disabled={isSaving}
          onPress={editing.openNew}
        />
      </SlideOpen>
    </SkeletonScope>
  );
}
