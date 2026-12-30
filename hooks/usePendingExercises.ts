import { useAuth } from "@/context/AuthContext";
import {
  onPendingExercisesChange,
  pendingExercisesOf,
  type PendingExercise,
} from "@/lib/pendingExercises";
import { invalidateExerciseLists } from "@/lib/queries/exercise";
import { sendPendingExercises } from "@/lib/sendExercises";
import { onlineManager, useQueryClient } from "@tanstack/react-query";
import { useEffect, useSyncExternalStore } from "react";
import { AppState } from "react-native";

/** The user's exercises that are only on this phone so far. */
export function usePendingExercises(): readonly PendingExercise[] {
  const uid = useAuth().user?.uid;
  return useSyncExternalStore(onPendingExercisesChange, () =>
    pendingExercisesOf(uid),
  );
}

/**
 * Sends the exercises kept on the phone when the app starts, comes to the
 * front, or gets its connection back. For the root of the app.
 */
export function useSendPendingExercises(): void {
  const uid = useAuth().user?.uid;
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!uid) return;
    const sendAll = () => {
      sendPendingExercises(uid, (log) =>
        invalidateExerciseLists(queryClient, log.date),
      ).catch((error) => {
        console.error("Could not read the exercises on the phone:", error);
      });
    };

    sendAll();
    const stopOnline = onlineManager.subscribe((isOnline) => {
      if (isOnline) sendAll();
    });
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") sendAll();
    });
    return () => {
      stopOnline();
      appState.remove();
    };
  }, [uid, queryClient]);
}
