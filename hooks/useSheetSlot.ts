import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

interface SheetSlot {
  Content: () => ReactNode;
  fill: (content: ReactNode) => void;
}

function createSheetSlot(initial: ReactNode): SheetSlot {
  let content = initial;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    Content: function SheetSlotContent() {
      return useSyncExternalStore(subscribe, () => content);
    },
    fill: (next) => {
      content = next;
      listeners.forEach((listener) => listener());
    },
  };
}

/**
 * A component that always shows the latest `content`, but is itself the same
 * one on every render.
 *
 * A bottom sheet takes its handle and footer as components, and mounts them
 * again whenever they change. They sit in a portal, so context does not reach
 * them either.
 */
export function useSheetSlot(content: ReactNode): () => ReactNode {
  const [slot] = useState(() => createSheetSlot(content));

  useEffect(() => {
    slot.fill(content);
  }, [slot, content]);

  return slot.Content;
}
