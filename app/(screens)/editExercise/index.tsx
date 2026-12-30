import { Button } from "@/components/Button";
import { logEvent } from "@/lib/analytics/client";
import ExerciseNameInput from "@/components/exercise/ExerciseNameInput";
import MeasurementToggle from "@/components/exercise/MeasurementToggle";
import PreviousSessions from "@/components/exercise/PreviousSessions";
import { ThemedView } from "@/components/ThemedView";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import {
  SAMPLE_EXERCISE_LOGS,
  SAMPLE_FORM_SETS,
} from "@/constants/skeletonSamples";
import { queryKeys } from "@/constants/QueryKeys";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { editExerciseLog, getExerciseLogById } from "@/lib/firebase/exercise";
import { ExerciseLogSchema } from "@/types/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  type ScrollViewInstance,
} from "react-native";
import Animated, {
  Easing,
  FadeInUp,
  LinearTransition,
} from "react-native-reanimated";
import { z } from "zod";
import { AddSetCard } from "../../../components/exercise/AddSetCard";
import { getDefaultRepType } from "@/lib/offlineStorage";
import { toTitleCase } from "@/lib/utils";

type ExerciseLog = z.infer<typeof ExerciseLogSchema>;

export default function Index() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const queryClient = useQueryClient();
  const { handleQueryError, handleMutationError } = useServerErrorHandler();

  const {
    data: exercise,
    isLoading: isExerciseLogLoading,
    error: getExerciseLog,
  } = useQuery({
    queryFn: () => getExerciseLogById(exerciseId),
    queryKey: queryKeys.exerciseLogs.byId(exerciseId),
  });

  useEffect(() => {
    if (getExerciseLog) {
      handleQueryError(getExerciseLog);
    }
  }, [getExerciseLog, handleQueryError]);

  const editExerciseLogMutation = useMutation({
    mutationFn: (data: ExerciseLog) => editExerciseLog(exerciseId, data),
    onError: (error) => {
      handleMutationError(error);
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

  const [titleError, setTitleError] = useState(false);
  const [title, setTitle] = useState<string | undefined>(undefined);
  const [sets, setSets] = useState<
    {
      id: number;
      reps: string;
      value: string;
      setType: "warmup" | "normal" | "failure" | "drop" | "pr" | "failedpr";
    }[]
  >([]);

  const [isRepsFixed, setIsRepsFixed] = useState(false);

  useEffect(() => {
    getDefaultRepType().then(setIsRepsFixed);
  }, []);

  const [isEditting, setIsEditting] = useState(false);
  const [measurement, setMeasurement] = useState<
    "kg" | "lbs" | "time" | "distance" | "steps"
  >("kg");

  // Load the form from each new version of the exercise. Done while rendering,
  // as React recommends for state that follows changing data, rather than in
  // an effect that first renders the form empty.
  const [loadedExercise, setLoadedExercise] = useState<typeof exercise>();
  if (exercise && exercise !== loadedExercise) {
    setLoadedExercise(exercise);
    setTitle(toTitleCase(exercise.activity));
    setSets(
      exercise.sets?.map((s, index) => ({
        id: index,
        reps: "reps" in s ? (s.reps ?? "1") : "1",
        value: s.value ?? "0",
        setType: s.setType as
          "warmup" | "normal" | "failure" | "drop" | "pr" | "failedpr",
      })) ?? [],
    );
    setMeasurement(
      (exercise.sets[0]?.measure ?? "kg") as
        "kg" | "lbs" | "time" | "distance" | "steps",
    );
  }

  // Track previous length
  const prevLengthRef = useRef(sets.length);

  const handleMeasurementChange = (
    newMeasurement: "kg" | "lbs" | "time" | "distance" | "steps",
  ) => {
    if (newMeasurement !== measurement) {
      setSets([]); // Reset sets only when measurement actually changes
    }
    setMeasurement(newMeasurement);
  };

  const addSet = () => {
    const newSet = {
      id: Date.now(),
      reps: "1",
      value: "0",
      setType: "normal" as const,
    };
    setSets((prev) => [...prev, newSet]);
  };

  const removeSet = (id: number) => {
    Keyboard.dismiss();
    setSets((prev) => prev.filter((s) => s.id !== id));
  };

  const updateReps = (id: number, newReps: string) => {
    setSets((prev) =>
      prev.map((s) => (s.id === id ? { ...s, reps: newReps } : s)),
    );
  };

  const updateValue = (id: number, newValue: string) => {
    setSets((prev) =>
      prev.map((s) => (s.id === id ? { ...s, value: newValue } : s)),
    );
  };

  const updateSetType = (
    id: number,
    newSetType: "warmup" | "normal" | "failure" | "drop" | "pr" | "failedpr",
  ) => {
    setSets((prev) =>
      prev.map((s) => (s.id === id ? { ...s, setType: newSetType } : s)),
    );
  };

  const copySet = (id: number) => {
    Keyboard.dismiss();
    setSets((prev) => {
      const setToCopy = prev.find((s) => s.id === id);
      if (!setToCopy) return prev;

      const newSet = { ...setToCopy, id: Date.now() };
      return [...prev, newSet];
    });
  };

  const logExercise = async () => {
    if (!title?.trim()) {
      setTitleError(true);
      console.warn("Please enter an exercise name");
      return;
    }

    if (sets.length === 0) {
      console.warn("Add at least one set");
      return;
    }

    try {
      setIsEditting(true);
      const formattedSets = sets.map(({ value, reps, setType }) => {
        // Create the correct object structure based on measurement type
        switch (measurement) {
          case "kg":
            return {
              measure: "kg" as const,
              setType: setType,
              value: value || "",
              reps: reps || "",
            };
          case "lbs":
            return {
              measure: "lbs" as const,
              setType: setType,
              value: value || "",
              reps: reps || "",
            };
          case "time":
            return {
              measure: "time" as const,
              setType: setType as "warmup" | "normal" | "failure" | "pr",
              value: value || "",
            };
          case "distance":
            return {
              measure: "distance" as const,
              setType: setType as "warmup" | "normal" | "failure" | "pr",
              value: value || "",
            };
          case "steps":
            return {
              measure: "steps" as const,
              setType: setType as "warmup" | "normal" | "failure" | "pr",
              value: value || "",
            };
          default:
            // Fallback (should never reach here)
            return {
              measure: "kg" as const,
              setType: setType,
              value: value || "",
              reps: reps || "",
            };
        }
      });

      const payload = {
        date: new Date().toLocaleDateString("en-CA"),
        activity: title.trim().toLowerCase(),
        sets: formattedSets,
      };

      await editExerciseLogMutation.mutateAsync(payload);

      console.log("Exercise logged successfully!", payload);
      router.push("/(tabs)");

      setTitle("");
      setSets([]);
      setIsEditting(false);
    } catch (error) {
      console.error("Failed to log exercise:", error);
    }
  };

  // The form's own state stays empty until the exercise arrives.
  const shownTitle = isExerciseLogLoading
    ? SAMPLE_EXERCISE_LOGS[0].activity
    : (title ?? "");
  const shownSets = isExerciseLogLoading ? SAMPLE_FORM_SETS : sets;

  return (
    <SkeletonScope loading={isExerciseLogLoading} fill>
      <ThemedView className="px-4 my-4">
        {titleError ? (
          <>
            <Text className="text-red-500 mb-2">
              Please enter an exercise name
            </Text>
            <ExerciseNameInput title={shownTitle} setTitle={setTitle} />
          </>
        ) : (
          <ExerciseNameInput title={shownTitle} setTitle={setTitle} />
        )}
      </ThemedView>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={-50}
      >
        <ScrollView
          ref={scrollRef}
          className="flex-1 p-4"
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          onContentSizeChange={() => {
            /* if (sets.length > prevLengthRef.current) {
                scrollRef.current?.scrollToEnd({ animated: true });
              } */
            prevLengthRef.current = sets.length;
          }}
        >
          {/* Measurement Selector */}
          <ThemedView className="mb-4">
            <MeasurementToggle
              value={measurement}
              onChange={handleMeasurementChange}
            />
          </ThemedView>
          <ThemedView className="w-full mb-8">
            {shownSets.map((set, index) => {
              // Calculate display index - only count normal sets
              const displayIndex =
                shownSets
                  .slice(0, index + 1)
                  .filter((s) => s.setType === "normal").length - 1;

              return (
                <Animated.View
                  key={set.id}
                  layout={LinearTransition}
                  entering={FadeInUp.easing(Easing.out(Easing.cubic))}
                >
                  <AddSetCard
                    id={set.id}
                    index={displayIndex}
                    reps={set.reps}
                    value={set.value}
                    setType={set.setType}
                    measurement={measurement}
                    repType={isRepsFixed ? "fixed" : "range"}
                    onRepsChange={updateReps}
                    onValueChange={updateValue}
                    onSetTypeChange={updateSetType}
                    onRemove={removeSet}
                    onCopy={copySet}
                  />
                </Animated.View>
              );
            })}

            <Animated.View
              layout={LinearTransition}
              className="flex-row items-start justify-between mt-2"
            >
              <Button onPress={addSet} className="mb-12">
                + Enter Set
              </Button>
            </Animated.View>
            <Animated.View
              layout={LinearTransition}
              className="items-center justify-between mb-16"
            >
              <Button
                type="primary"
                onPress={logExercise}
                disabled={isEditting}
              >
                {isEditting ? "Editting Exercise..." : "Edit Exercise"}
              </Button>
            </Animated.View>
            {!!title?.trim() && (
              <Animated.View
                layout={LinearTransition}
                className="items-center justify-between mt-2 mb-16"
              >
                <PreviousSessions title={title} />
              </Animated.View>
            )}
          </ThemedView>
        </ScrollView>
      </KeyboardAvoidingView>
    </SkeletonScope>
  );
}
