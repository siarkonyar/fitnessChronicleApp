import { labelsQuery } from "@/lib/queries/label";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

export interface LabelEditing {
  /** The label whose editor is open, or null. */
  openId: string | null;
  /** Whether the form for a new label is open. */
  isAdding: boolean;
  /** The form is open because there are no labels, not because of a tap. */
  isAutoOpened: boolean;
  /** An editor is being saved or deleted, so it must stay as it is. */
  isBusy: boolean;
  setIsBusy: (isBusy: boolean) => void;
  openLabel: (id: string) => void;
  openNew: () => void;
  /** The form for a new label is in use: labels that load leave it open. */
  keepNew: () => void;
  /** Closes this label's editor, and leaves one opened since alone. */
  closeLabel: (id: string) => void;
  closeNew: () => void;
  /** Back to how the list first opens. */
  reset: () => void;
}

interface EditingState {
  openId: string | null;
  /** "auto" until the user opens or closes anything. */
  adding: boolean | "auto";
}

const INITIAL: EditingState = { openId: null, adding: "auto" };
const CLOSED: EditingState = { openId: null, adding: false };

/** Which editor of a label list is open: one label, the new one, or none. */
export function useLabelEditing(): LabelEditing {
  const [state, setState] = useState(INITIAL);
  const [isBusy, setIsBusy] = useState(false);
  // Only follows the cache. The list itself loads the labels, once shown.
  const { data: labels } = useQuery({ ...labelsQuery(), enabled: false });

  const isAutoOpened = state.adding === "auto" && labels?.length === 0;
  const isOpenLabelThere = labels?.some((label) => label.id === state.openId);

  const closeIf = (isOpen: (current: EditingState) => boolean) =>
    setState((current) => (isOpen(current) ? CLOSED : current));

  return {
    openId: isOpenLabelThere ? state.openId : null,
    isAdding: state.adding === true || isAutoOpened,
    isAutoOpened,
    isBusy,
    setIsBusy,
    openLabel: (id) => setState({ openId: id, adding: false }),
    openNew: () => setState({ openId: null, adding: true }),
    keepNew: () =>
      setState((current) =>
        current.adding === "auto" ? { ...current, adding: true } : current,
      ),
    closeLabel: (id) => closeIf((current) => current.openId === id),
    closeNew: () => closeIf((current) => current.adding !== false),
    reset: () => {
      setState(INITIAL);
      setIsBusy(false);
    },
  };
}
