import ExerciseFormPage from "@/components/exercise/ExerciseFormPage";
import { useAuth } from "@/context/AuthContext";
import { useConfirmLeave } from "@/hooks/useConfirmLeave";
import { useExerciseForm } from "@/hooks/useExerciseForm";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { parseCopiedSets, type ExerciseLog } from "@/lib/exerciseForm";
import { WAITS_FOR_CONNECTION } from "@/lib/offlineMutations";
import { getDefaultMeasurement } from "@/lib/offlineStorage";
import { invalidateAfterLogging } from "@/lib/queries/exercise";
import { submitExercise } from "@/lib/sendExercises";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";

export default function Index() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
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

  useConfirmLeave(form.sets.sets.length > 0 && form.differsFrom(copied));

  useEffect(() => {
    // Copied sets bring their own unit.
    if (!copySets) getDefaultMeasurement().then(setMeasure);
  }, [copySets, setMeasure]);

  const { mutateAsync, isPending } = useMutation({
    // It must also run without a connection, to keep the exercise on the phone.
    networkMode: "always",
    meta: WAITS_FOR_CONNECTION,
    mutationFn: (exercise: ExerciseLog) => {
      if (!user) throw new Error("User not authenticated");
      return submitExercise(user.uid, exercise, (saved) =>
        invalidateAfterLogging(queryClient, saved.date),
      );
    },
    onError: (error) => {
      handleMutationError(error);
    },
    onSuccess: (result, variables) => {
      // measure comes off the first set: the form forces one measure for the
      // whole log, so any set reports the same value.
      logEvent("exercise_logged", {
        measure: variables.sets[0]?.measure ?? "kg",
        set_count: variables.sets.length,
        source: result === "saved" ? "online" : "offline",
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
