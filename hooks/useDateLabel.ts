import { queryKeys } from "@/constants/QueryKeys";
import type { SavedLabel } from "@/hooks/useLabelRows";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { asignLabelToDay, deleteAssignment } from "@/lib/firebase/label";
import { labelAssignmentByDateQuery } from "@/lib/queries/label";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

/** What a date's label becomes. */
interface LabelChange {
  date: string;
  label: SavedLabel | null;
}

/** The label of one date, and ways to change it. */
export function useDateLabel(date: string) {
  const { handleMutationError, handleQueryError } = useServerErrorHandler();
  const queryClient = useQueryClient();
  // Shown instead of the loaded label until the date has loaded again, so the
  // old one does not come back for a moment.
  const [pending, setPending] = useState<LabelChange | null>(null);
  // A second quick tap comes before the rows are drawn as off.
  const isSending = useRef(false);
  const { data, isLoading, error } = useQuery(labelAssignmentByDateQuery(date));

  useEffect(() => {
    if (error) {
      handleQueryError(error);
    }
  }, [error, handleQueryError]);

  const clearPending = (change: LabelChange) =>
    setPending((current) => (current === change ? null : current));

  const loadAgain = async (change: LabelChange) => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.labelAssignments.all,
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.labels.prevExercises,
      }),
    ]);
    clearPending(change);
  };

  const { mutate, isPending: isSaving } = useMutation({
    mutationFn: async ({ date: day, label }: LabelChange) => {
      if (label) await asignLabelToDay({ date: day, labelId: label.id });
      else await deleteAssignment(day);
    },
    onError: (saveError, change) => {
      console.error("Failed to change the label of a day:", saveError);
      clearPending(change);
      handleMutationError(saveError);
    },
    onSuccess: (_result, change) => {
      if (change.label) logEvent("label_assigned", {});
      setPending(change);
      // Not awaited: the change is saved, so the sheet can close.
      void loadAgain(change);
    },
    onSettled: () => {
      isSending.current = false;
    },
  });

  /** Calls onDone once the label is saved, or could not be. */
  const assign = (label: SavedLabel, onDone: () => void) => {
    if (isSending.current) return;
    isSending.current = true;
    const change = { date, label };
    setPending(change);
    mutate(change, { onSettled: onDone });
  };

  /** Calls onDone once the label is removed. */
  const remove = (onDone: () => void) => {
    if (isSending.current) return;
    isSending.current = true;
    mutate({ date, label: null }, { onSuccess: onDone });
  };

  return {
    label: pending?.date === date ? pending.label : (data ?? null),
    isLoading,
    isSaving,
    assign,
    remove,
  };
}
