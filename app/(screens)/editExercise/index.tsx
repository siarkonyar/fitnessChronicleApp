import ExerciseFormPage from "@/components/exercise/ExerciseFormPage";
import { queryKeys } from "@/constants/QueryKeys";
import { useExerciseForm } from "@/hooks/useExerciseForm";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import type { ExerciseLog } from "@/lib/exerciseForm";
import { editExerciseLog, getExerciseLogById } from "@/lib/firebase/exercise";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";

export default function Index() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>();
  const queryClient = useQueryClient();
  const { handleQueryError, handleMutationError } = useServerErrorHandler();
  const form = useExerciseForm();

  const {
    data: exercise,
    isLoading,
    error,
  } = useQuery({
    queryFn: () => getExerciseLogById(exerciseId),
    queryKey: queryKeys.exerciseLogs.byId(exerciseId),
  });

  useEffect(() => {
    if (error) handleQueryError(error);
  }, [error, handleQueryError]);

  // Load the form from each new version of the exercise. Done while rendering,
  // as React recommends for state that follows changing data, rather than in
  // an effect that first renders the form empty.
  const [loadedExercise, setLoadedExercise] = useState<typeof exercise>();
  if (exercise && exercise !== loadedExercise) {
    setLoadedExercise(exercise);
    form.load(exercise);
  }

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (data: ExerciseLog) => editExerciseLog(exerciseId, data),
    onError: (mutationError) => {
      handleMutationError(mutationError);
    },
    onSuccess: (_data, variables) => {
      logEvent("exercise_edited", {
        measure: variables.sets[0]?.measure ?? "kg",
        set_count: variables.sets.length,
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.exerciseLogs.byDate(variables.date),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.exerciseLogs.byMonth(variables.date.slice(0, 7)),
      });
    },
  });

  const saveChanges = async (changed: ExerciseLog) => {
    try {
      await mutateAsync(changed);
      router.push("/(tabs)");
      form.reset();
    } catch (saveError) {
      console.error("Failed to edit exercise:", saveError);
    }
  };

  return (
    <ExerciseFormPage
      title="Edit exercise"
      form={form}
      saveLabel="Save changes"
      savingLabel="Saving..."
      isSaving={isPending}
      canSave={exercise !== undefined && form.differsFrom(exercise)}
      onSave={saveChanges}
      isLoading={isLoading}
    />
  );
}
