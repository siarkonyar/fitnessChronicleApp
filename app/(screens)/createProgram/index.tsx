import ProgramForm from "@/components/ProgramForm";
import { queryKeys } from "@/constants/QueryKeys";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { addProgram } from "@/lib/firebase/program";
import type { ProgramDay } from "@/lib/programForm";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";

export default function CreateProgramScreen() {
  const queryClient = useQueryClient();
  const { handleMutationError } = useServerErrorHandler();

  const addProgramMutation = useMutation({
    mutationFn: ({ name, days }: { name: string; days: ProgramDay[] }) =>
      addProgram(name, days),
    onError: (error) => {
      handleMutationError(error);
    },
    onSuccess: (_data, variables) => {
      // source separates a program someone built by hand from one the coach
      // proposed and they accepted — the AI screen reports "ai" for the same
      // event. Without it both look identical in the funnel.
      logEvent("program_created", {
        day_count: variables.days.length,
        source: "manual",
      });

      queryClient.invalidateQueries({ queryKey: queryKeys.programs.all });
    },
  });

  const handleSave = async (name: string, days: ProgramDay[]) => {
    try {
      // Passed here, it is skipped if the user has left the page by then.
      await addProgramMutation.mutateAsync(
        { name, days },
        { onSuccess: () => router.back() },
      );
    } catch (error) {
      console.error("Failed to create program:", error);
    }
  };

  return (
    <ProgramForm
      title="Create program"
      saveLabel="Create program"
      savingLabel="Creating..."
      nameError="Enter a program name to create it"
      // Once saved, the page is on its way out and must not save again.
      isSaving={addProgramMutation.isPending || addProgramMutation.isSuccess}
      onSave={handleSave}
    />
  );
}
