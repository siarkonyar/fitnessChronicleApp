import { Button } from "@/components/Button";
import LabelCard, { type LabelCardProps } from "@/components/cards/LabelCard";
import LabelEditor from "@/components/cards/LabelEditor";
import { AddRow } from "@/components/ui/AddRow";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { SlideOpen } from "@/components/ui/SlideOpen";
import { SAMPLE_LABELS } from "@/constants/skeletonSamples";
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
  /** How "Add label" looks. "none" when it is elsewhere, as in a footer. */
  addControl?: "row" | "button" | "none";
  /** Shown while there are no labels and no form for a new one. */
  emptyState?: React.ReactNode;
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
        onBusyChange={editing.setBusy}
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

  return {
    labels: isLoading ? SAMPLE_LABELS : data,
    isLoading,
    // Labels that could not be read may well exist.
    isEmpty: !isLoading && data !== NO_LABELS && data.length === 0,
  };
}

/** The user's labels, each with an editor that opens in its place. */
export default function LabelList({
  editing,
  addControl = "row",
  emptyState,
  keepInView,
  onAdded,
  ...rowProps
}: LabelListProps) {
  const { labels, isLoading, isEmpty } = useLabels();
  const { rows, dropRow } = useLabelRows(labels, editing.openId);
  const isAddingOff = rowProps.isSaving || editing.isBusy;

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
      <SlideOpen open={isEmpty && !editing.isAdding}>{emptyState}</SlideOpen>
      <LabelEditor
        // A form open from the start is just there, not sliding in.
        key={isLoading ? "loading" : "loaded"}
        isOpen={editing.isAdding}
        onOpen={(view) => keepInView?.(view, { now: true })}
        onType={editing.keepNew}
        onBusyChange={editing.setBusy}
        onDone={onAdded}
        onClose={editing.closeNew}
      />
      <SlideOpen open={addControl !== "none" && !editing.isAdding}>
        {addControl === "button" ? (
          <Button
            className="my-2"
            accessibilityRole="button"
            disabled={isAddingOff}
            onPress={editing.openNew}
          >
            Add label
          </Button>
        ) : (
          <AddRow
            label="Add label"
            isInset
            disabled={isAddingOff}
            onPress={editing.openNew}
          />
        )}
      </SlideOpen>
    </SkeletonScope>
  );
}
