import ExerciseFormPage from "@/components/exercise/ExerciseFormPage";
import { queryKeys } from "@/constants/QueryKeys";
import { useExerciseForm } from "@/hooks/useExerciseForm";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { parseCopiedSets, type ExerciseLog } from "@/lib/exerciseForm";
import { addExerciseLog } from "@/lib/firebase/exercise";
import { getDefaultMeasurement } from "@/lib/offlineStorage";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";

export default function Index() {
  const queryClient = useQueryClient();
  const { handleMutationError } = useServerErrorHandler();
  const { copyActivity, copySets } = useLocalSearchParams<{
    copyActivity?: string;
    copySets?: string;
  }>();
  const [copied] = useState(() => ({
    activity: copyActivity ?? "",
    sets: parseCopiedSets(copySets),
  }));
  const form = useExerciseForm(copied);
  const { setMeasure } = form;

  useEffect(() => {
    // Copied sets bring their own unit.
    if (!copySets) getDefaultMeasurement().then(setMeasure);
  }, [copySets, setMeasure]);

  const { mutateAsync, isPending } = useMutation({
    mutationFn: addExerciseLog,
    onError: (error) => {
      handleMutationError(error);
    },
    onSuccess: (_data, variables) => {
      // measure comes off the first set: the form forces one measure for the
      // whole log, so any set reports the same value.
      logEvent("exercise_logged", {
        measure: variables.sets[0]?.measure ?? "kg",
        set_count: variables.sets.length,
        source: "online",
      });

      // Invalidate queries to refetch data
      queryClient.invalidateQueries({
        queryKey: queryKeys.exerciseLogs.byDate(variables.date),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.exerciseLogs.byMonth(variables.date.slice(0, 7)),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.latestExercises.all,
      });
    },
  });

  const saveLog = async (exercise: ExerciseLog) => {
    try {
      await mutateAsync(exercise);
      router.push("/(tabs)");
      form.reset();
    } catch (error) {
      console.error("Failed to log exercise:", error);
    }
  };

  return (
    <ExerciseFormPage
      title="Log exercise"
      form={form}
      saveLabel="Log exercise"
      savingLabel="Logging..."
      missingNameError="Enter an exercise name to log it"
      isSaving={isPending}
      onSave={saveLog}
      copyable
    />
  );
}
