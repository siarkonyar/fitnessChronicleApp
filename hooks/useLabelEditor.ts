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
function useLabelMutations(id: string | undefined) {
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
  });

  const deleteMutation = useMutation({
    mutationFn: (labelId: string) => deleteLabel(labelId),
    onError: (error) => {
      console.error("Failed to delete label:", error);
      handleMutationError(error);
    },
    onSuccess: refreshLabels,
  });

  return { saveMutation, deleteMutation };
}

/**
 * The fields and actions of one label's editor.
 *
 * @param label The label to edit, or undefined for a new one.
 * @param onDone Called once the label is saved or deleted.
 */
export function useLabelEditor(
  label: SavedLabel | undefined,
  onDone: () => void,
) {
  const [symbol, setSymbol] = useState(label?.label ?? "");
  const [name, setName] = useState(label?.description ?? "");
  const { saveMutation, deleteMutation } = useLabelMutations(label?.id);
  const isBusy = saveMutation.isPending || deleteMutation.isPending;
  // A second quick tap comes before the buttons are drawn as off.
  const isSending = useRef(false);

  const values = { label: symbol.trim(), description: name.trim() };
  const isFilled = values.label !== "" && values.description !== "";

  const callbacks = {
    onSuccess: onDone,
    onSettled: () => {
      isSending.current = false;
    },
  };

  const save = () => {
    if (!isFilled || isSending.current) return;
    isSending.current = true;
    Keyboard.dismiss();
    saveMutation.mutate(values, callbacks);
  };

  const remove = (id: string) => {
    if (isSending.current) return;
    isSending.current = true;
    deleteMutation.mutate(id, callbacks);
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
    typeSymbol: (text: string) =>
      setSymbol((current) => pickSymbol(text, current)),
    name,
    setName,
    canSave: isFilled && !isBusy,
    isBusy,
    save,
    confirmRemove,
  };
}
