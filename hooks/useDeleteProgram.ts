import { queryKeys } from "@/constants/QueryKeys";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { deleteProgram } from "@/lib/firebase/program";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";

export interface DeleteProgram {
  /** Asks first, then deletes the program. */
  askToDelete: (programId: string) => void;
  isDeleting: boolean;
}

/** Deletes one of the user's programs. `onDeleted` runs once it is gone. */
export function useDeleteProgram(onDeleted?: () => void): DeleteProgram {
  const queryClient = useQueryClient();
  const { handleMutationError } = useServerErrorHandler();

  const { mutate, isPending } = useMutation({
    mutationFn: (programId: string) => deleteProgram(programId),
    onError: (error) => {
      handleMutationError(error);
    },
    onSuccess: () => {
      logEvent("program_deleted", {});

      queryClient.invalidateQueries({ queryKey: queryKeys.programs.all });
      onDeleted?.();
    },
  });

  const askToDelete = (programId: string) => {
    Alert.alert(
      "Delete Program",
      "Are you sure you want to delete this program?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => mutate(programId),
        },
      ],
    );
  };

  return { askToDelete, isDeleting: isPending };
}
