import { useAuth } from "@/context/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { usePendingExercises } from "@/hooks/usePendingExercises";
import { monthsOf } from "@/lib/ai/readDays";
import { getTodayString } from "@/lib/dateUtils";
import { exerciseLogsByMonthQuery } from "@/lib/queries/exercise";
import { labelAssignmentsByMonthQuery, labelsQuery } from "@/lib/queries/label";
import { streakQuery } from "@/lib/queries/streak";
import { showInWidget } from "@/lib/trainingWidget";
import {
  EMPTY_WIDGET,
  WIDGET_WEEKS,
  type TrainingWidgetProps,
} from "@/widgets/types";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AppState, useWindowDimensions } from "react-native";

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
 * Keeps the Home Screen widget equal to the user's days, and empties it when
 * nobody is signed in. For the root of the app.
 */
export function useTrainingWidget(): void {
  const uid = useAuth().user?.uid;
  const today = useToday();
  const { fontScale } = useWindowDimensions();
  const theme = useColorScheme();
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
        ? results.flatMap(({ data }) => data?.uniqueDates ?? [])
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
  const { data: streakWeeks } = useQuery(streakQuery(uid));

  // Compared as text, so that the widget is drawn again only for a change.
  let content: string | null = null;
  if (!uid) {
    content = JSON.stringify(EMPTY_WIDGET);
  } else if (logs && assignments && labels && streakWeeks !== undefined) {
    const symbolById = new Map(labels.map(({ id, label }) => [id, label]));
    const props: TrainingWidgetProps = {
      ...EMPTY_WIDGET,
      trainedDates: [
        ...new Set([...logs, ...pending.map(({ log }) => log.date)]),
      ].sort(),
      symbols: Object.fromEntries(
        assignments.flatMap(({ date, labelId }) => {
          const symbol = symbolById.get(labelId);
          return symbol ? [[date, symbol]] : [];
        }),
      ),
      streakWeeks,
      fontScale,
    };
    content = JSON.stringify(props);
  }

  // Android draws the widget in the theme of that moment and does not follow a
  // later change by itself, so a new theme sends the same content again.
  useEffect(() => {
    if (content) showInWidget(JSON.parse(content));
  }, [content, today, theme]);
}
