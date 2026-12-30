import ExerciseCard from "@/components/exercise/ExerciseCard";
import ShareDayModal, {
  ShareDayModalRef,
} from "@/components/modals/ShareDayModal";
import ShareWorkoutButton from "@/components/ShareWorkoutButton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { SAMPLE_EXERCISE_LOGS } from "@/constants/skeletonSamples";
import type { DragSignal } from "@/hooks/useDragSignal";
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

  const { data, isLoading, error } = useQuery(
    exerciseLogsByDateQuery(selectedDate),
  );
  const logs = isLoading ? SAMPLE_EXERCISE_LOGS : data;

  useEffect(() => {
    if (error) {
      handleQueryError(error);
    }
  }, [error, handleQueryError]);

  let emptyDay = (
    <ThemedView className="items-center pt-8">
      <ThemedText className="font-semibold text-center">
        No exercise logs found for {"\n"}
        {formatDateAsString(selectedDate)}.{" "}
      </ThemedText>
    </ThemedView>
  );

  // Get today's date in yyyy-mm-dd format
  const today = getTodayString();

  // Compare and switch
  switch (true) {
    case selectedDate === today:
      emptyDay = (
        <ThemedView className="px-6 rounded-xl max-w-md mx-auto">
          <ThemedText className="font-semibold text-center">
            You haven&apos;t started your workout yet. Ready to{" "}
            <ThemedText className="font-bold">crush</ThemedText> it today?{"\n"}{" "}
            <ThemedText>🚀💪</ThemedText>
          </ThemedText>

          <ThemedView className="items-center mt-4">
            <Button
              onPress={() => {
                router.push("/(screens)/logExercise");
              }}
            >
              Log Exercise
            </Button>
          </ThemedView>
        </ThemedView>
      );
      break;
    case selectedDate < today:
      emptyDay = (
        <ThemedView className="px-6 rounded-xl max-w-md mx-auto">
          <ThemedText className="font-semibold text-center">
            Seems like it was a
            <ThemedText className="font-bold"> rest day</ThemedText>. {"\n"} The
            perfect time to{" "}
            <ThemedText className="font-bold">recharge </ThemedText>
            and get ready for your next workout! <ThemedText>🛌💪</ThemedText>
          </ThemedText>
        </ThemedView>
      );
      break;
    case selectedDate > today:
      emptyDay = (
        <ThemedView className="px-6 rounded-xl max-w-md mx-auto">
          <ThemedText className="font-semibold text-center">
            Your workout is waiting.{"\n"}
            <ThemedText className="font-bold">Prepare</ThemedText> to make it
            count!{"\n"}
            <ThemedText>💪✨</ThemedText>
          </ThemedText>
        </ThemedView>
      );
      break;
  }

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
          <ThemedText type="subtitle" className="my-8 text-center">
            Exercise Log
          </ThemedText>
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
        ) : (
          <>{emptyDay}</>
        )}
      </ThemedView>

      {!isLoading && logs && logs.length > 0 && (
        <ShareDayModal ref={shareDayModalRef} logs={logs} date={selectedDate} />
      )}
    </SkeletonScope>
  );
}
