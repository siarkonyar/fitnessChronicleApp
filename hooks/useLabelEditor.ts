import { queryKeys } from "@/constants/QueryKeys";
import type { SavedLabel } from "@/hooks/useLabelRows";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { addLabel, deleteLabel, editLabel } from "@/lib/firebase/label";
import { pickSymbol } from "@/lib/labelSymbol";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Alert, Keyboard } from "react-native";

interface LabelValues {
  label: string;
  description: string;
}

/** Saves a new or changed label, and deletes one. */
function useLabelMutations(id: string | undefined, onSettled: () => void) {
  const { handleMutationError } = useServerErrorHandler();
  const queryClient = useQueryClient();

  // Finished once the list has loaded again, so that an editor closes on the
  // label as it now is.
  const refreshLabels = async () => {
    if (id !== undefined) {
      queryClient.invalidateQueries({ queryKey: queryKeys.labels.byId(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.labelAssignments.all });
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.labels.all });
  };

  const saveMutation = useMutation({
    mutationFn: async (values: LabelValues) => {
      if (id === undefined) await addLabel({ ...values, dates: [] });
      else await editLabel(id, values);
    },
    onError: (error) => {
      console.error("Failed to save label:", error);
      handleMutationError(error);
    },
    onSuccess: () => {
      if (id === undefined) logEvent("label_created", {});
      return refreshLabels();
    },
    onSettled,
  });

  const deleteMutation = useMutation({
    mutationFn: (labelId: string) => deleteLabel(labelId),
    onError: (error) => {
      console.error("Failed to delete label:", error);
      handleMutationError(error);
    },
    onSuccess: refreshLabels,
    onSettled,
  });

  return { saveMutation, deleteMutation };
}

interface LabelEditorOptions {
  /** The label to edit, or undefined for a new one. */
  label: SavedLabel | undefined;
  /** Called when a field changes. */
  onType?: () => void;
  /** Called when saving or deleting starts, and when it ends either way. */
  onBusyChange: (isBusy: boolean) => void;
  /** Called once the label is saved or deleted. */
  onDone: () => void;
}

/** The fields and actions of one label's editor. */
export function useLabelEditor({
  label,
  onType,
  onBusyChange,
  onDone,
}: LabelEditorOptions) {
  const [symbol, setSymbol] = useState(label?.label ?? "");
  const [name, setName] = useState(label?.description ?? "");
  // A second quick tap comes before the buttons are drawn as off.
  const isSending = useRef(false);
  const { saveMutation, deleteMutation } = useLabelMutations(label?.id, () => {
    isSending.current = false;
    onBusyChange(false);
  });
  const isBusy = saveMutation.isPending || deleteMutation.isPending;

  const values = { label: symbol.trim(), description: name.trim() };
  const isFilled = values.label !== "" && values.description !== "";

  const start = () => {
    isSending.current = true;
    onBusyChange(true);
  };

  const save = () => {
    if (!isFilled || isSending.current) return;
    start();
    Keyboard.dismiss();
    saveMutation.mutate(values, { onSuccess: onDone });
  };

  const remove = (id: string) => {
    if (isSending.current) return;
    start();
    deleteMutation.mutate(id, { onSuccess: onDone });
  };

  const confirmRemove = () => {
    if (!label) return;
    Alert.alert("Delete Label", "Are you sure you want to delete this label?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => remove(label.id) },
    ]);
  };

  return {
    symbol,
    typeSymbol: (text: string) => {
      setSymbol((current) => pickSymbol(text, current));
      onType?.();
    },
    name,
    typeName: (text: string) => {
      setName(text);
      onType?.();
    },
    canSave: isFilled && !isBusy,
    isBusy,
    save,
    confirmRemove,
  };
}
