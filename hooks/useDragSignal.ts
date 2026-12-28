import { useState } from "react";

type DragListener = () => void;

export function createDragSignal() {
  const listeners = new Set<DragListener>();

  return {
    /** Goes on a scroll view's onScrollBeginDrag. */
    emit: () => listeners.forEach((listener) => listener()),
    /** Returns a function that stops listening. */
    subscribe: (listener: DragListener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type DragSignal = ReturnType<typeof createDragSignal>;

/** Tells parts of a page that the user started scrolling, without rendering. */
export function useDragSignal(): DragSignal {
  const [signal] = useState(createDragSignal);
  return signal;
}
