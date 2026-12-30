import { useState } from "react";

/**
 * How often something has been opened, counting while it renders. As the key of
 * a form that slides or fades away, it starts each opening afresh, even one
 * that comes before the last has finished closing.
 */
export function useOpenCount(isOpen: boolean): number {
  const [seen, setSeen] = useState({ isOpen, count: 0 });
  if (seen.isOpen !== isOpen) {
    setSeen({ isOpen, count: seen.count + (isOpen ? 1 : 0) });
  }
  return seen.count;
}
