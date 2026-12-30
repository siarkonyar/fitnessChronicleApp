import ExerciseCard, {
  type ExerciseCardProps,
} from "@/components/exercise/ExerciseCard";
import { Feather } from "@/components/ui/Icons";
import SectionHeading from "@/components/ui/SectionHeading";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { SAMPLE_EXERCISE_LOGS } from "@/constants/skeletonSamples";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { formatSessionDate } from "@/lib/dateUtils";
import { toStoredName } from "@/lib/exerciseForm";
import { previousSessionsQuery, SESSIONS_PER_PAGE } from "@/lib/queries/exercise";
import { useInfiniteQuery } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";

export type Session = ExerciseCardProps["exercise"];

/** The sessions to show for this exercise, and a way to show more. */
function usePreviousSessions(name: string) {
  const { handleQueryError } = useServerErrorHandler();
  const query = useInfiniteQuery(previousSessionsQuery(name));
  const { data: loaded = [], error, hasNextPage } = query;

  // Belongs to one name, so another exercise starts from the first page.
  const [page, setPage] = useState({ name, shown: SESSIONS_PER_PAGE });
  const shown = page.name === name ? page.shown : SESSIONS_PER_PAGE;

  useEffect(() => {
    if (error) handleQueryError(error);
  }, [error, handleQueryError]);

  const viewMore = () => {
    // Fewer than shown means the last attempt to load more failed.
    const next = loaded.length > shown ? shown + SESSIONS_PER_PAGE : shown;
    setPage({ name, shown: next });
    if (hasNextPage && loaded.length <= next) query.fetchNextPage();
  };

  return {
    sessions: [...loaded.slice(0, shown)].sort((a, b) =>
      b.date.localeCompare(a.date),
    ),
    isLoading: query.isLoading,
    isLoadingMore: query.isFetchingNextPage,
    hasMore: loaded.length > shown || hasNextPage,
    viewMore,
  };
}

function ViewMore({
  isLoading,
  onPress,
}: {
  isLoading: boolean;
  onPress: () => void;
}) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isLoading, busy: isLoading }}
      disabled={isLoading}
      onPress={onPress}
      className={`h-[48px] flex-row items-center justify-center gap-[8px] active:opacity-70 ${isLoading ? "opacity-50" : ""}`}
    >
      <SkeletonText
        className="text-base font-semibold"
        style={{ color: palette.text }}
      >
        View more
      </SkeletonText>
      <Feather name="chevron-down" size={20} color={palette.highlight} />
    </Pressable>
  );
}

export interface PreviousSessionsProps {
  /** The exercise typed so far; must not be blank. */
  title: string;
  /** Takes a session to copy. Without it the cards cannot be copied. */
  onCopy?: (session: Session) => void;
}

/** The latest logs of one exercise, under the log and edit forms. */
export default function PreviousSessions({
  title,
  onCopy,
}: PreviousSessionsProps) {
  const theme = useColorScheme() ?? "light";
  const muted = Colors[theme].mutedText;
  const { sessions, isLoading, isLoadingMore, hasMore, viewMore } =
    usePreviousSessions(toStoredName(title));
  const shown = isLoading ? SAMPLE_EXERCISE_LOGS : sessions;

  return (
    <SkeletonScope loading={isLoading} className="mt-[32px]">
      <SectionHeading>Previous sessions</SectionHeading>
      {/* Each card brings 12 of the 24 points below it. */}
      <View className="pt-[16px] gap-[12px]">
        {shown.map((session) => (
          <View key={session.id}>
            <SkeletonText
              className="mb-[8px] text-sm leading-[20px] font-medium"
              style={{ color: muted }}
            >
              {formatSessionDate(session.date)}
            </SkeletonText>
            <ExerciseCard
              exercise={session}
              copyable={onCopy !== undefined}
              onCopy={onCopy && (() => onCopy(session))}
            />
          </View>
        ))}
        {shown.length === 0 && (
          <SkeletonText
            className="text-sm leading-[20px]"
            style={{ color: muted }}
          >
            No previous exercise found
          </SkeletonText>
        )}
      </View>
      {hasMore && <ViewMore isLoading={isLoadingMore} onPress={viewMore} />}
    </SkeletonScope>
  );
}
