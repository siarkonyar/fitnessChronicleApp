import { useEffect } from "react";

let covers = 0;

/**
 * Says that a sheet or dialog covers the page, until the returned function is
 * called. Calling that more than once is fine.
 */
export function coverPage(): () => void {
  let isCovering = true;
  covers += 1;

  return () => {
    if (!isCovering) return;
    isCovering = false;
    covers -= 1;
  };
}

/** Covers the page while the calling component is mounted. */
export function useCoverPage(): void {
  useEffect(() => coverPage(), []);
}

/** Whether a sheet or dialog covers the page right now. */
export const isPageCovered = (): boolean => covers > 0;
