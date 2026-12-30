import ProgramForm from "@/components/ProgramForm";
import { ThemedText } from "@/components/ThemedText";
import FormPage from "@/components/ui/FormPage";
import { IconButton } from "@/components/ui/IconButton";
import { Colors } from "@/constants/Colors";
import { queryKeys } from "@/constants/QueryKeys";
import { useDeleteProgram } from "@/hooks/useDeleteProgram";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { updateProgram } from "@/lib/firebase/program";
import { goBack } from "@/lib/goBack";
import type { ProgramDay } from "@/lib/programForm";
import type { ProgramWithIdSchema } from "@/types/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import type { z } from "zod";

type ProgramWithId = z.infer<typeof ProgramWithIdSchema>;

const PAGE_TITLE = "Edit program";

export default function EditProgramScreen() {
  const { program: programParam } = useLocalSearchParams<{ program: string }>();
  const queryClient = useQueryClient();
  const { handleMutationError } = useServerErrorHandler();
  const [isDeleted, setIsDeleted] = useState(false);

  const program = useMemo<ProgramWithId | null>(() => {
    if (!programParam) return null;
    try {
      return JSON.parse(programParam) as ProgramWithId;
    } catch {
      return null;
    }
  }, [programParam]);

  const updateProgramMutation = useMutation({
    mutationFn: ({ name, days }: { name: string; days: ProgramDay[] }) => {
      if (!program) throw new Error("Program not found.");
      return updateProgram(program.id, { name, days });
    },
    onError: (mutationError) => {
      handleMutationError(mutationError);
    },
    onSuccess: (_data, variables) => {
      logEvent("program_edited", { day_count: variables.days.length });

      queryClient.invalidateQueries({ queryKey: queryKeys.programs.all });
      if (program) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.programs.byId(program.id),
        });
      }
    },
  });

  // Once saved, the page is on its way out and must not save again.
  const isSaving =
    updateProgramMutation.isPending || updateProgramMutation.isSuccess;

  const { askToDelete, isDeleting } = useDeleteProgram(() => {
    setIsDeleted(true);
    goBack();
  });
  const isLeaving = isDeleting || isDeleted;

  const handleSave = async (name: string, days: ProgramDay[]) => {
    try {
      // Passed here, it is skipped if the user has left the page by then.
      await updateProgramMutation.mutateAsync(
        { name, days },
        { onSuccess: goBack },
      );
    } catch (submitError) {
      console.error("Failed to update program:", submitError);
    }
  };

  if (!program) {
    return (
      <FormPage title={PAGE_TITLE}>
        <ThemedText
          className="mt-[28px] text-base font-semibold text-center"
          lightColor={Colors.light.mutedText}
          darkColor={Colors.dark.mutedText}
        >
          Program not found
        </ThemedText>
      </FormPage>
    );
  }

  return (
    <ProgramForm
      title={PAGE_TITLE}
      headerRight={
        <IconButton
          icon="delete"
          accessibilityLabel="Delete program"
          disabled={isSaving || isLeaving}
          onPress={() => askToDelete(program.id)}
        />
      }
      initialName={program.name}
      initialDays={program.days}
      saveLabel="Save changes"
      savingLabel="Saving..."
      nameError="Enter a program name to save it"
      isSaving={isSaving}
      canSave={!isLeaving}
      onSave={handleSave}
    />
  );
}
