import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import type { ViewInstance } from "react-native";

/** Gets the view that opened. What it returns runs when the view closes. */
export type OpenViewHandler = (view: ViewInstance) => (() => void) | undefined;

/** A ref for a view that is reported to `onOpen` for as long as it is open. */
export function useOpenView(
  isOpen: boolean,
  onOpen?: OpenViewHandler,
): RefObject<ViewInstance | null> {
  const view = useRef<ViewInstance>(null);
  const handleOpen = useEffectEvent(() =>
    view.current ? onOpen?.(view.current) : undefined,
  );

  useEffect(() => {
    if (isOpen) return handleOpen();
  }, [isOpen]);

  return view;
}
