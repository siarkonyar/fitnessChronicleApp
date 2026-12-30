import { queryKeys } from "@/constants/QueryKeys";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { deleteExerciseLog } from "@/lib/firebase/exercise";
import { deleteOfflineExercise } from "@/lib/offlineStorage";
import { coverPage } from "@/lib/pageCover";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";

interface LogToDelete {
  id: string;
  date: string;
}

/**
 * Asks first, then deletes the log. With `offline` the log is one saved on the
 * device, and `offline` tells the list to reload.
 */
export function useExerciseDeletion(
  { id, date }: LogToDelete,
  offline?: () => void,
): () => void {
  const { handleMutationError } = useServerErrorHandler();
  const queryClient = useQueryClient();
  const deleteExerciseMutation = useMutation({
    mutationFn: deleteExerciseLog,
    onError: (error) => {
      handleMutationError(error);
    },
    onSuccess: () => {
      logEvent("exercise_deleted", {});

      queryClient.invalidateQueries({
        queryKey: queryKeys.exerciseLogs.byDate(date),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.exerciseLogs.byMonth(date.slice(0, 7)),
      });
    },
  });

  return () => {
    const uncoverPage = coverPage();
    Alert.alert(
      "Delete Exercise Log",
      "Are you sure you want to delete this exercise log?",
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: uncoverPage,
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            uncoverPage();
            if (offline) {
              await deleteOfflineExercise(id);
              offline(); // Notify parent component to refresh
              return;
            }
            await deleteExerciseMutation.mutateAsync(id);
          },
        },
      ],
    );
  };
}
