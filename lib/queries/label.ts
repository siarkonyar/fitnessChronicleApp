import { queryKeys } from "@/constants/QueryKeys";
import {
  getAllLabels,
  getAllLabelsFromMonth,
  getLabelAsignmentByDate,
} from "@/lib/firebase/label";
import { queryOptions } from "@tanstack/react-query";

export const labelsQuery = () =>
  queryOptions({
    queryKey: queryKeys.labels.all,
    queryFn: () => getAllLabels(),
  });

export const labelAssignmentByDateQuery = (date: string) =>
  queryOptions({
    queryKey: queryKeys.labelAssignments.byDate(date),
    queryFn: () => getLabelAsignmentByDate(date),
  });

export const labelAssignmentsByMonthQuery = (month: string) =>
  queryOptions({
    queryKey: queryKeys.labelAssignments.byMonth(month),
    queryFn: () => getAllLabelsFromMonth(month),
  });
