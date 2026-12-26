import { useEffect } from "react";

let openSheets = 0;

/** Counts a bottom sheet as open while the calling component is mounted. */
export function useCountAsOpenSheet(): void {
  useEffect(() => {
    openSheets += 1;
    return () => {
      openSheets -= 1;
    };
  }, []);
}

/** Whether a bottom sheet covers the page right now. */
export const isAnySheetOpen = (): boolean => openSheets > 0;
