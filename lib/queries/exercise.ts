import { queryKeys } from "@/constants/QueryKeys";
import {
  getExerciseLogByDate,
  getExerciseLogsByMonth,
} from "@/lib/firebase/exercise";
import { queryOptions } from "@tanstack/react-query";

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
