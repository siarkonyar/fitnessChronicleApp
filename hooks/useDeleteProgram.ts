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

/**
 * Deletes one of the user's programs. `onDeleted` runs once it is gone, unless
 * the component has unmounted by then: without a connection that can be long
 * after the user left the page.
 */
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
          // Passed here, it is skipped after an unmount; the rest is not.
          onPress: () =>
            mutate(programId, { onSuccess: () => onDeleted?.() }),
        },
      ],
    );
  };

  return { askToDelete, isDeleting: isPending };
}
