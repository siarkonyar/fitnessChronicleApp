import { MAX_MONTHS_SHOWN, monthsOf, type DateRange } from "@/lib/ai/readDays";
import { exerciseLogsByMonthQuery } from "@/lib/queries/exercise";
import { labelAssignmentsByMonthQuery, labelsQuery } from "@/lib/queries/label";
import { useQueries, useQuery } from "@tanstack/react-query";

/**
 * The user's own days in the last months of a range, for drawing what the coach
 * reads. Only decoration, so a failed request leaves its days empty: the coach
 * reads them on the server by itself.
 */
export function useTrainedDates(range: DateRange): ReadonlySet<string> {
  return useQueries({
    queries: monthsOf(range).slice(-MAX_MONTHS_SHOWN).map(exerciseLogsByMonthQuery),
    combine: (results) =>
      new Set(results.flatMap(({ data }) => data?.uniqueDates ?? [])),
  });
}

/** The symbol of the label on each labelled day, by date. */
export function useDaySymbols(range: DateRange): ReadonlyMap<string, string> {
  const { data: labels } = useQuery(labelsQuery());
  const assignments = useQueries({
    queries: monthsOf(range)
      .slice(-MAX_MONTHS_SHOWN)
      .map(labelAssignmentsByMonthQuery),
    combine: (results) => results.flatMap(({ data }) => data ?? []),
  });

  return new Map(
    assignments.flatMap(({ date, labelId }) => {
      const symbol = labels?.find(({ id }) => id === labelId)?.label;
      return symbol ? [[date, symbol] as const] : [];
    }),
  );
}
