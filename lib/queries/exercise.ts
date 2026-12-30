import { queryKeys } from "@/constants/QueryKeys";
import { nameForms } from "@/lib/exerciseNames";
import {
  getAllExerciseNames,
  getExerciseLogByDate,
  getExerciseLogsByMonth,
  getLatestExercisesByName,
} from "@/lib/firebase/exercise";
import {
  infiniteQueryOptions,
  queryOptions,
  type QueryClient,
} from "@tanstack/react-query";

/*
 * One definition per query, shared by the component that shows the data and
 * the screen that waits for it, so both observe the same request.
 */

export const exerciseLogsByDateQuery = (date: string) =>
  queryOptions({
    queryKey: queryKeys.exerciseLogs.byDate(date),
    queryFn: () => getExerciseLogByDate(date),
  });

export const exerciseLogsByMonthQuery = (month: string) =>
  queryOptions({
    queryKey: queryKeys.exerciseLogs.byMonth(month),
    queryFn: () => getExerciseLogsByMonth(month),
  });

export const exerciseNamesQuery = queryOptions({
  queryKey: queryKeys.exerciseNames.all,
  queryFn: () => getAllExerciseNames(),
});

/** Without them, a search for an exercise still tries the usual forms. */
const rememberedNames = async (client: QueryClient): Promise<string[]> => {
  try {
    const names = await client.ensureQueryData(exerciseNamesQuery);
    return names.map(({ name }) => name);
  } catch (error) {
    console.warn("Could not load the exercise names:", error);
    return [];
  }
};

/** How many previous sessions are shown, and added each time. */
export const SESSIONS_PER_PAGE = 3;

/**
 * The latest sessions of one exercise, always one more than is shown, which
 * tells whether there are more. The next page holds the earlier ones too, so
 * only the last page is kept. A cursor instead would have to survive the
 * persisted cache, and would skip logs synced together at the same time.
 */
export const previousSessionsQuery = (name: string) =>
  infiniteQueryOptions({
    queryKey: queryKeys.latestExercises.byName(name),
    queryFn: async ({ pageParam, client }) =>
      getLatestExercisesByName(
        nameForms(name, await rememberedNames(client)),
        pageParam,
      ),
    initialPageParam: SESSIONS_PER_PAGE + 1,
    getNextPageParam: (lastPage, _pages, count) =>
      lastPage.length < count ? undefined : count + SESSIONS_PER_PAGE,
    maxPages: 1,
    select: ({ pages }) => pages[pages.length - 1],
  });

/** Reloads every list that a saved or deleted log of this date can be in. */
export function invalidateExerciseLists(
  queryClient: QueryClient,
  date: string,
): void {
  // Also in tabs that are hidden. Otherwise the calendar would first show its
  // old list when it is opened. A request from before the save is dropped,
  // because a first load is not started anew by invalidating it.
  [
    queryKeys.exerciseLogs.byDate(date),
    queryKeys.exerciseLogs.byMonth(date.slice(0, 7)),
  ].forEach((queryKey) => {
    void queryClient.cancelQueries({ queryKey });
    void queryClient.invalidateQueries({ queryKey, refetchType: "all" });
  });
  [
    queryKeys.latestExercises.all,
    queryKeys.labels.prevExercises,
  ].forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
}

/** After an exercise was logged. The first one of a week raises the streak. */
export function invalidateAfterLogging(
  queryClient: QueryClient,
  date: string,
): void {
  invalidateExerciseLists(queryClient, date);
  queryClient.invalidateQueries({ queryKey: queryKeys.streak.all });
}
