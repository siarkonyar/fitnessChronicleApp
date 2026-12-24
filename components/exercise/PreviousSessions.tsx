import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { queryKeys } from "@/constants/QueryKeys";
import { SAMPLE_EXERCISE_LOGS } from "@/constants/skeletonSamples";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { formatDateAsString } from "@/lib/dateUtils";
import { getLatestExercisesByName } from "@/lib/firebase/exercise";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect } from "react";
import GetExerciseCard from "./GetExerciseCard";

const MAX_SESSIONS = 4;

interface PreviousSessionsProps {
  /** The exercise typed so far; must not be blank. */
  title: string;
  copyable?: boolean;
}

/** The latest logs of one exercise, under the log and edit forms. */
export default function PreviousSessions({
  title,
  copyable,
}: PreviousSessionsProps) {
  const { handleQueryError } = useServerErrorHandler();
  const name = title.trim().toLowerCase();

  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.latestExercises.byName(name),
    queryFn: () => getLatestExercisesByName(name),
  });

  useEffect(() => {
    if (error) handleQueryError(error);
  }, [error, handleQueryError]);

  const loadedSessions = error ? [] : (data ?? []);
  const sessions = [...(isLoading ? SAMPLE_EXERCISE_LOGS : loadedSessions)]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_SESSIONS);

  return (
    <SkeletonScope loading={isLoading} className="w-full">
      <ThemedText type="title" className="font-bold mb-8 text-center">
        Previous sessions
      </ThemedText>
      {sessions.length > 0 ? (
        sessions.map((exercise, index) => (
          <ThemedView key={exercise.id} className="flex-col items-end w-full">
            <ThemedText
              lightColor={Colors.light.mutedText}
              darkColor={Colors.dark.mutedText}
              className="mb-2"
            >
              {formatDateAsString(exercise.date)}
            </ThemedText>
            <GetExerciseCard
              exercise={exercise}
              index={index}
              copyable={copyable}
            />
          </ThemedView>
        ))
      ) : (
        <ThemedText className="text-gray-500 text-center">
          No previous exercise found
        </ThemedText>
      )}
    </SkeletonScope>
  );
}
