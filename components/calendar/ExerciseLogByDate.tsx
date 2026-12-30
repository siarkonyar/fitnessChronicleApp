import ExerciseCard from "@/components/exercise/ExerciseCard";
import PendingExercises from "@/components/exercise/PendingExercises";
import ShareDayModal, {
  ShareDayModalRef,
} from "@/components/modals/ShareDayModal";
import ShareWorkoutButton from "@/components/ShareWorkoutButton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import EmptyState from "@/components/ui/EmptyState";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { SAMPLE_EXERCISE_LOGS } from "@/constants/skeletonSamples";
import type { DragSignal } from "@/hooks/useDragSignal";
import { usePendingExercises } from "@/hooks/usePendingExercises";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import {
  formatDateAsString,
  getTodayString,
  timestampToMillis,
} from "@/lib/dateUtils";
import { exerciseLogsByDateQuery } from "@/lib/queries/exercise";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React, { useEffect, useRef, type RefObject } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { Button } from "../Button";
import DateLabelAssignment from "./DateLabelAssignment";

export default function ExerciseLogByDate({
  selectedDate,
  scrollRef,
  dragSignal,
  coveredTop,
}: {
  selectedDate: string;
  scrollRef: RefObject<ScrollViewInstance | null>;
  dragSignal: DragSignal;
  /** How much of the scroll view's top is behind the page's header. */
  coveredTop: number;
}) {
  const { handleQueryError } = useServerErrorHandler();
  const shareDayModalRef = useRef<ShareDayModalRef>(null);

  const { data, isLoading, error, refetch } = useQuery(
    exerciseLogsByDateQuery(selectedDate),
  );
  const logs = isLoading ? SAMPLE_EXERCISE_LOGS : data;
  // The request failed or waits for a connection, so the day may have logs,
  // also when an older answer had none.
  const isUnknown = !isLoading && (data === undefined || error !== null);

  useEffect(() => {
    if (error) {
      handleQueryError(error);
    }
  }, [error, handleQueryError]);

  const pending = usePendingExercises();
  const hasPending =
    !isLoading && pending.some(({ log }) => log.date === selectedDate);

  const today = getTodayString();
  const isToday = selectedDate === today;
  const isFuture = selectedDate > today;

  return (
    <SkeletonScope loading={isLoading}>
      <ThemedView className="items-center my-8">
        <ThemedText type="title" className="pb-0 mb-[16px] text-center">
          {formatDateAsString(selectedDate)}
        </ThemedText>

        <View className="w-full px-[16px]">
          <DateLabelAssignment
            selectedDate={selectedDate}
            buttonText="Assign label"
            isCentered
          />
        </View>
        {logs && logs.length > 0 ? (
          <View className="z-10 flex-row items-center justify-between w-full px-4 my-8">
            <ThemedText type="subtitle" className="flex-1 pr-3">
              Exercise Log
            </ThemedText>
            <ShareWorkoutButton
              // Another day starts without the bubble of this one.
              key={selectedDate}
              scrollRef={scrollRef}
              dragSignal={dragSignal}
              coveredTop={coveredTop}
              onPress={() => shareDayModalRef.current?.present()}
            />
          </View>
        ) : (
          <ThemedText type="subtitle" className="mt-8 text-center">
            Exercise Log
          </ThemedText>
        )}

        {hasPending && (
          <View className="w-full px-4 pt-4">
            <PendingExercises date={selectedDate} />
          </View>
        )}
        {logs && logs.length > 0 ? (
          <ThemedView className="w-full p-4">
            {[...logs]
              .sort(
                (a, b) =>
                  timestampToMillis(a.createdAt) -
                  timestampToMillis(b.createdAt),
              )
              .map((log, index) => (
                <ExerciseCard key={index} exercise={log} copyable />
              ))}
          </ThemedView>
        ) : isUnknown ? (
          <View className="items-center px-6">
            <EmptyState
              icon="cloud-off"
              title="Exercises not loaded"
              description="Check your connection and try again."
            />
            <Button accessibilityRole="button" onPress={() => refetch()}>
              Try again
            </Button>
          </View>
        ) : hasPending ? null : (
          <View className="items-center px-6">
            <EmptyState
              icon={isFuture ? "calendar" : "fitness-center"}
              title={isToday ? "No exercises logged yet" : "No exercises logged"}
              description={
                isToday
                  ? "Log your first exercise to start today’s workout."
                  : isFuture
                    ? "You can log exercises when this day arrives."
                    : "There are no workout entries for this day."
              }
            />
            {isToday && (
              <Button onPress={() => router.push("/(screens)/logExercise")}>
                Log Exercise
              </Button>
            )}
          </View>
        )}
      </ThemedView>

      {!isLoading && logs && logs.length > 0 && (
        <ShareDayModal ref={shareDayModalRef} logs={logs} date={selectedDate} />
      )}
    </SkeletonScope>
  );
}
