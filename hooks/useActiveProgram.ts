import { queryKeys } from "@/constants/QueryKeys";
import { logEvent } from "@/lib/analytics/client";
import { daysBetween, getTodayString } from "@/lib/dateUtils";
import { updateUserSettings } from "@/lib/firebase/user";
import { WAITS_FOR_CONNECTION } from "@/lib/offlineMutations";
import {
  applyProgramDayLabel,
  type ProgramDayLabelChange,
} from "@/lib/programDayLabel";
import { programsQuery } from "@/lib/queries/program";
import { userSettingsQuery } from "@/lib/queries/user";
import { computeProgramDay } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { useServerErrorHandler } from "./useServerErrorHandler";

/** An automatic move to the program day of a new date. */
interface DayAdvance extends ProgramDayLabelChange {
  dayIndex: number;
}

export function useActiveProgram() {
  const queryClient = useQueryClient();
  const { handleQueryError, handleMutationError } = useServerErrorHandler();

  const {
    data: settings,
    isLoading: isLoadingSettings,
    error: settingsError,
  } = useQuery(userSettingsQuery());

  const {
    data: programs,
    isLoading: isLoadingPrograms,
    error: programsError,
  } = useQuery(programsQuery());

  useEffect(() => {
    if (settingsError) handleQueryError(settingsError);
  }, [settingsError, handleQueryError]);

  useEffect(() => {
    if (programsError) handleQueryError(programsError);
  }, [programsError, handleQueryError]);

  const activeProgram = programs?.find(
    (program) => program.id === settings?.activeProgramId,
  );

  const programDay = useMemo(
    () => computeProgramDay(settings, activeProgram),
    [settings, activeProgram],
  );

  // Counts the user's own choices, so that a slow automatic advance does not
  // overwrite one made in the meantime.
  const choiceCount = useRef(0);

  // The scope runs the changes one after another, so the last one wins.
  const { mutateAsync: applyDayLabel } = useMutation({
    scope: { id: "programDayLabel" },
    mutationFn: applyProgramDayLabel,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.labelAssignments.all,
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.labels.prevExercises,
      });
    },
  });

  /** For a choice of the user, who is told when the label cannot be saved. */
  const applyChosenDayLabel = (change: ProgramDayLabelChange) => {
    applyDayLabel(change).catch(handleMutationError);
  };

  /** What a choice of the user starts from, kept until it is saved. */
  const startChoice = () => {
    choiceCount.current += 1;
    return { date: getTodayString(), previousDays: activeProgram?.days };
  };

  const { mutate: advanceDay } = useMutation({
    meta: WAITS_FOR_CONNECTION,
    // The label goes first: if it fails, the day is not saved as advanced and
    // the next launch tries both again. The day shown is right either way.
    mutationFn: async ({ dayIndex, ...change }: DayAdvance) => {
      const choicesBefore = choiceCount.current;
      await applyDayLabel(change);
      if (choiceCount.current !== choicesBefore) return;
      await updateUserSettings({
        activeProgramDay: dayIndex,
        activeProgramDayDate: change.date,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userSettings.all });
    },
  });

  // Read on every render, so the day also advances when midnight passes while
  // the app stays open.
  const today = getTodayString();

  // Depend on `mutate` alone: the mutation object is new on every render, so
  // depending on it would repeat a failing save without end.
  useEffect(() => {
    if (!settings || !activeProgram) return;
    if (activeProgram.days.length === 0) return;
    if (settings.activeProgramDayDate === undefined) return;

    const elapsed = daysBetween(settings.activeProgramDayDate, today);
    if (elapsed <= 0) return;

    const nextDay = computeProgramDay(settings, activeProgram);
    if (nextDay === undefined) return;

    const day = activeProgram.days[nextDay];
    if (!day) return;

    advanceDay({ dayIndex: nextDay, date: today, day });
  }, [settings, activeProgram, today, advanceDay]);

  const selectProgramMutation = useMutation({
    mutationFn: (programId: string) =>
      updateUserSettings({
        activeProgramId: programId,
        activeProgramDay: 0,
        activeProgramDayDate: getTodayString(),
      }),
    onMutate: startChoice,
    onSuccess: (_result, programId, start) => {
      logEvent("program_selected", {});

      queryClient.invalidateQueries({ queryKey: queryKeys.userSettings.all });

      // From the cache: a program the coach just added may not be rendered yet.
      const day = queryClient
        .getQueryData(programsQuery().queryKey)
        ?.find((program) => program.id === programId)?.days[0];
      if (day) applyChosenDayLabel({ ...start, day });
    },
    onError: (error) => {
      handleMutationError(error);
    },
  });

  const selectProgramDayMutation = useMutation({
    mutationFn: (day: number) =>
      updateUserSettings({
        activeProgramDay: day,
        // The day is chosen for today. With an older date, the days since then
        // would be added to it.
        activeProgramDayDate: getTodayString(),
      }),
    onMutate: startChoice,
    onSuccess: (_result, dayIndex, start) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userSettings.all });

      const day = start.previousDays?.[dayIndex];
      if (day) applyChosenDayLabel({ ...start, day });
    },
    onError: (error) => {
      handleMutationError(error);
    },
  });

  const removeProgramSelectionMutation = useMutation({
    mutationFn: () =>
      updateUserSettings({
        activeProgramId: "",
        activeProgramDay: 0,
        activeProgramDayDate: getTodayString(),
      }),
    onMutate: startChoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userSettings.all });
    },
    onError: (error) => {
      handleMutationError(error);
    },
  });

  return {
    activeProgram,
    programDay,
    selectProgram: selectProgramMutation.mutate,
    selectProgramDay: selectProgramDayMutation.mutate,
    removeProgramSelection: removeProgramSelectionMutation.mutate,
    isSelecting: selectProgramMutation.isPending,
    isLoading: isLoadingSettings || isLoadingPrograms,
    isRemovingSelection: removeProgramSelectionMutation.isPending,
  };
}
