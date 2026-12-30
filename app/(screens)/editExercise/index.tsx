import ExerciseFormPage from "@/components/exercise/ExerciseFormPage";
import { queryKeys } from "@/constants/QueryKeys";
import { useConfirmLeave } from "@/hooks/useConfirmLeave";
import { useExerciseForm } from "@/hooks/useExerciseForm";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import type { ExerciseLog } from "@/lib/exerciseForm";
import { editExerciseLog, getExerciseLogById } from "@/lib/firebase/exercise";
import { invalidateExerciseLists } from "@/lib/queries/exercise";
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

  // The form follows new versions of the exercise until something is changed in
  // it. Every reload is a new object, even with the same content, and must not
  // take away what was typed or close the open set. Done while rendering, as
  // React recommends for state that follows changing data, rather than in an
  // effect that first renders the form empty.
  const [loadedExercise, setLoadedExercise] = useState<typeof exercise>();
  if (exercise && exercise !== loadedExercise) {
    setLoadedExercise(exercise);
    const isUntouched = !loadedExercise || !form.differsFrom(loadedExercise);
    if (isUntouched && form.differsFrom(exercise)) form.load(exercise);
  }

  const [isSaved, setIsSaved] = useState(false);
  const hasChanges = exercise !== undefined && form.differsFrom(exercise);
  useConfirmLeave(hasChanges && !isSaved);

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

      invalidateExerciseLists(queryClient, variables.date);
      queryClient.invalidateQueries({
        queryKey: queryKeys.exerciseLogs.byId(exerciseId),
      });
    },
  });

  const saveChanges = async (changed: ExerciseLog) => {
    if (!exercise) return;
    try {
      // The form dates what it saves today. An edit stays on its own day.
      await mutateAsync({ ...changed, date: exercise.date });
      setIsSaved(true);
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
      missingNameError="Enter an exercise name to save it"
      isSaving={isPending}
      canSave={hasChanges}
      onSave={saveChanges}
      isLoading={isLoading}
    />
  );
}
