import { Button } from "@/components/Button";
import { logEvent } from "@/lib/analytics/client";
import ExerciseNameInput from "@/components/exercise/ExerciseNameInput";
import MeasurementToggle from "@/components/exercise/MeasurementToggle";
import PreviousSessions from "@/components/exercise/PreviousSessions";
import { ThemedView } from "@/components/ThemedView";
import { queryKeys } from "@/constants/QueryKeys";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { addExerciseLog } from "@/lib/firebase/exercise";
import { getDefaultMeasurement, getDefaultRepType } from "@/lib/offlineStorage";
import { toTitleCase } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { AddSetCard } from "../../../components/exercise/AddSetCard";

export default function Index() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const queryClient = useQueryClient();
  const { handleMutationError } = useServerErrorHandler();
  const { copyActivity, copySets } = useLocalSearchParams<{
    copyActivity?: string;
    copySets?: string;
  }>();

  const addExerciseLogMutation = useMutation({
    mutationFn: addExerciseLog,
    onError: (error) => {
      handleMutationError(error);
    },
    onSuccess: (data, variables) => {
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
    },
  });

  const [titleError, setTitleError] = useState(false);
  const [title, setTitle] = useState(toTitleCase(copyActivity ?? ""));
  const [sets, setSets] = useState<
    {
      id: number;
      reps: string;
      value: string;
      setType: "warmup" | "normal" | "failure" | "drop" | "pr" | "failedpr";
    }[]
  >(() => {
    if (!copySets) return [];
    try {
      const parsed = JSON.parse(copySets) as {
        measure: string;
        setType: "warmup" | "normal" | "failure" | "drop" | "pr" | "failedpr";
        value?: string;
        reps?: string;
      }[];
      return parsed.map((s, i) => ({
        id: Date.now() + i,
        reps: s.reps ?? "1",
        value: s.value ?? "0",
        setType: s.setType ?? "normal",
      }));
    } catch {
      return [];
    }
  });
  const [isRepsFixed, setIsRepsFixed] = useState(false);

  const [isLogging, setIsLogging] = useState(false);
  const [measurement, setMeasurement] = useState<
    "kg" | "lbs" | "time" | "distance" | "steps"
  >(() => {
    if (!copySets) return "kg";
    try {
      const parsed = JSON.parse(copySets) as { measure: string }[];
      const m = parsed[0]?.measure;
      if (
        m === "kg" ||
        m === "lbs" ||
        m === "time" ||
        m === "distance" ||
        m === "steps"
      )
        return m;
    } catch {
      // fall through
    }
    return "kg";
  });

  useEffect(() => {
    getDefaultRepType().then(setIsRepsFixed);
    if (!copySets) {
      getDefaultMeasurement().then(setMeasurement);
    }
  }, [copySets]);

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
    if (!title.trim()) {
      setTitleError(true);
      console.warn("Please enter an exercise name");
      return;
    }

    if (sets.length === 0) {
      console.warn("Add at least one set");
      return;
    }

    try {
      setIsLogging(true);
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

      await addExerciseLogMutation.mutateAsync(payload);

      console.log("Exercise logged successfully!", payload);
      router.push("/(tabs)");

      setTitle("");
      setSets([]);
      setIsLogging(false);
    } catch (error) {
      console.error("Failed to log exercise:", error);
    }
  };

  return (
    <ThemedView className="flex-1">
      <ThemedView className="px-4 my-4">
        {titleError ? (
          <>
            <Text className="text-red-500 mb-2">
              Please enter an exercise name
            </Text>
            <ExerciseNameInput title={title} setTitle={setTitle} />
          </>
        ) : (
          <ExerciseNameInput title={title} setTitle={setTitle} />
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
            {sets.map((set, index) => {
              // Calculate display index - only count normal sets
              const displayIndex =
                sets.slice(0, index + 1).filter((s) => s.setType === "normal")
                  .length - 1;

              return (
                <View key={set.id}>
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
                </View>
              );
            })}

            <View className="flex-row items-start justify-between mt-2">
              <Button onPress={addSet} className="mb-12">
                + Enter Set
              </Button>
            </View>
            <Animated.View
              layout={LinearTransition}
              className="items-center justify-between mb-16"
            >
              <Button type="primary" onPress={logExercise} disabled={isLogging}>
                {isLogging ? "Logging Exercise..." : "Log Exercise"}
              </Button>
            </Animated.View>
            {title.trim().length > 0 && (
              <Animated.View
                layout={LinearTransition}
                className="items-center justify-between mt-2 mb-16"
              >
                <PreviousSessions title={title} copyable />
              </Animated.View>
            )}
          </ThemedView>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}
