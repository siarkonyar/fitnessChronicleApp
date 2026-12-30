import LabelCard, { type LabelCardProps } from "@/components/cards/LabelCard";
import LabelEditor from "@/components/cards/LabelEditor";
import { AddRow } from "@/components/ui/AddRow";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { SlideOpen } from "@/components/ui/SlideOpen";
import { SAMPLE_LABELS } from "@/constants/skeletonSamples";
import { useInsideBottomSheet } from "@/context/InsideBottomSheetContext";
import type { LabelEditing } from "@/hooks/useLabelEditing";
import type { KeepInView } from "@/hooks/useKeepInView";
import {
  useLabelRows,
  type LabelRow,
  type SavedLabel,
} from "@/hooks/useLabelRows";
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
  /** Scrolls to an editor that opens, from useKeepInView. */
  keepInView?: KeepInView["keep"];
  /** A new label was saved. It is the first of the list. */
  onAdded?: () => void;
}

interface LabelListRowProps extends Pick<
  LabelListProps,
  "editing" | "chosenId" | "onChoose" | "isSaving" | "onCard" | "keepInView"
> {
  row: LabelRow;
  /** A deleted label has slid shut. */
  onGone: () => void;
}

/** One label, or its editor in the same place. */
function LabelListRow({
  row: { label, isOpen, isNew, isLeaving },
  editing,
  chosenId,
  onChoose,
  isSaving,
  onCard,
  keepInView,
  onGone,
}: LabelListRowProps) {
  return (
    <SlideOpen open={!isLeaving} appear={isNew} onClosed={onGone}>
      <SlideOpen open={!isOpen}>
        <LabelCard
          label={label}
          isChosen={label.id === chosenId}
          isSaving={isSaving}
          disabled={editing.isBusy}
          onCard={onCard}
          onPress={onChoose && (() => onChoose(label))}
          onEdit={() => editing.openLabel(label.id)}
        />
      </SlideOpen>
      <LabelEditor
        isOpen={isOpen}
        label={label}
        onOpen={(view) => keepInView?.(view, { now: true })}
        onBusyChange={editing.setIsBusy}
        onClose={() => editing.closeLabel(label.id)}
      />
    </SlideOpen>
  );
}

/** The user's labels, or none if they cannot be read. */
function useLabels() {
  const { handleQueryError } = useServerErrorHandler();
  const { data = NO_LABELS, isLoading, error } = useQuery(labelsQuery());

  useEffect(() => {
    if (error) {
      handleQueryError(error);
    }
  }, [error, handleQueryError]);

  return { labels: isLoading ? SAMPLE_LABELS : data, isLoading };
}

/** The user's labels, each with an editor that opens in its place. */
export default function LabelList({
  editing,
  hasAddRow = true,
  keepInView,
  onAdded,
  ...rowProps
}: LabelListProps) {
  const isInsideSheet = useInsideBottomSheet();
  const { labels, isLoading } = useLabels();
  const { rows, dropRow } = useLabelRows(labels, editing.openId);
  // A page must not bring up the keyboard, or scroll, by itself.
  const isAddingAsked = isInsideSheet || !editing.isAutoOpened;

  return (
    <SkeletonScope loading={isLoading}>
      {rows.map((row) => (
        <LabelListRow
          key={row.label.id}
          row={row}
          editing={editing}
          keepInView={keepInView}
          onGone={() => dropRow(row.label.id)}
          {...rowProps}
        />
      ))}
      <LabelEditor
        // Without labels the form is there from the start, not sliding in.
        key={isLoading ? "loading" : "loaded"}
        isOpen={editing.isAdding}
        hasAutoFocus={isAddingAsked}
        onOpen={(view) => keepInView?.(view, { now: isAddingAsked })}
        onType={editing.keepNew}
        onBusyChange={editing.setIsBusy}
        onDone={onAdded}
        onClose={editing.closeNew}
      />
      <SlideOpen open={hasAddRow && !editing.isAdding}>
        <AddRow
          label="Add label"
          isInset
          disabled={rowProps.isSaving || editing.isBusy}
          onPress={editing.openNew}
        />
      </SlideOpen>
    </SkeletonScope>
  );
}
