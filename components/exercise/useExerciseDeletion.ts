import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { deleteExerciseLog } from "@/lib/firebase/exercise";
import { coverPage } from "@/lib/pageCover";
import { invalidateExerciseLists } from "@/lib/queries/exercise";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";

interface LogToDelete {
  id: string;
  date: string;
}

/** Asks first, then deletes the log. */
export function useExerciseDeletion({ id, date }: LogToDelete): () => void {
  const { handleMutationError } = useServerErrorHandler();
  const queryClient = useQueryClient();
  const deleteExerciseMutation = useMutation({
    mutationFn: deleteExerciseLog,
    onError: (error) => {
      handleMutationError(error);
    },
    onSuccess: () => {
      logEvent("exercise_deleted", {});

      invalidateExerciseLists(queryClient, date);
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
            await deleteExerciseMutation.mutateAsync(id);
          },
        },
      ],
    );
  };
}
