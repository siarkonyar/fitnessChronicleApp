import { queryKeys } from "@/constants/QueryKeys";
import { getStreak } from "@/lib/firebase/streaks";
import { queryOptions } from "@tanstack/react-query";

/** Signed out there is no streak to read, so the query waits for a user. */
export const streakQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: queryKeys.streak.all,
    queryFn: () => getStreak(),
    enabled: !!userId,
  });
