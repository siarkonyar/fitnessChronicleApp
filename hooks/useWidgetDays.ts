import { useAuth } from "@/context/AuthContext";
import { usePendingExercises } from "@/hooks/usePendingExercises";
import { monthsOf } from "@/lib/ai/readDays";
import { getTodayString } from "@/lib/dateUtils";
import { exerciseLogsByMonthQuery } from "@/lib/queries/exercise";
import { labelAssignmentsByMonthQuery, labelsQuery } from "@/lib/queries/label";
import { WIDGET_WEEKS } from "@/widgets/types";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The months that the grid can reach, up to the one of today. */
export const widgetMonths = (today: string): string[] => {
  const [year, month, day] = today.split("-").map(Number);
  const start = new Date(year, month - 1, day - WIDGET_WEEKS * 7, 12);
  return monthsOf({
    startDate: start.toLocaleDateString("en-CA"),
    endDate: today,
  });
};

/** Today's date, read again whenever the app comes to the front. */
function useToday(): string {
  const [today, setToday] = useState(getTodayString);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setToday(getTodayString());
    });
    return () => subscription.remove();
  }, []);
  return today;
}

/**
 * The logs and labels of the days that the Home Screen widgets show. `days` is
 * null until everything is read, and stays null when a request fails.
 */
export function useWidgetDays() {
  const uid = useAuth().user?.uid;
  const today = useToday();
  const months = widgetMonths(today);
  const pending = usePendingExercises();

  // Earlier months hardly change, and saving a log reloads its month anyway.
  // Reading them once a day keeps every start of the app from doing it.
  const staleTimeOf = (month: string) =>
    today.startsWith(month) ? undefined : { staleTime: DAY_MS };

  const logs = useQueries({
    queries: months.map((month) => ({
      ...exerciseLogsByMonthQuery(month),
      ...staleTimeOf(month),
      enabled: !!uid,
    })),
    combine: (results) =>
      results.every(({ data }) => data)
        ? {
            logs: results.flatMap(({ data }) => data?.logs ?? []),
            dates: results.flatMap(({ data }) => data?.uniqueDates ?? []),
          }
        : undefined,
  });
  const assignments = useQueries({
    queries: months.map((month) => ({
      ...labelAssignmentsByMonthQuery(month),
      ...staleTimeOf(month),
      enabled: !!uid,
    })),
    combine: (results) =>
      results.every(({ data }) => data)
        ? results.flatMap(({ data }) => data ?? [])
        : undefined,
  });
  const { data: labels } = useQuery({ ...labelsQuery(), enabled: !!uid });

  const days =
    logs && assignments && labels
      ? {
          // Those saved in the meantime are in both lists for a moment.
          logs: [
            ...logs.logs,
            ...pending
              .filter(({ id }) => !logs.logs.some((log) => log.id === id))
              .map(({ log }) => log),
          ],
          trainedDates: [
            ...new Set([...logs.dates, ...pending.map(({ log }) => log.date)]),
          ].sort(),
          assignments,
          labels,
        }
      : null;

  return { uid, today, days };
}
