import { queryKeys } from "@/constants/QueryKeys";
import { logEvent } from "@/lib/analytics/client";
import { daysBetween, getTodayString } from "@/lib/dateUtils";
import { updateUserSettings } from "@/lib/firebase/user";
import { programsQuery } from "@/lib/queries/program";
import { userSettingsQuery } from "@/lib/queries/user";
import { computeProgramDay } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useServerErrorHandler } from "./useServerErrorHandler";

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

  const { mutate: advanceDay } = useMutation({
    mutationFn: updateUserSettings,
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

    advanceDay({
      activeProgramDay: nextDay,
      activeProgramDayDate: today,
    });
  }, [settings, activeProgram, today, advanceDay]);

  const selectProgramMutation = useMutation({
    mutationFn: (programId: string) =>
      updateUserSettings({
        activeProgramId: programId,
        activeProgramDay: 0,
        activeProgramDayDate: getTodayString(),
      }),
    onSuccess: () => {
      logEvent("program_selected", {});

      queryClient.invalidateQueries({ queryKey: queryKeys.userSettings.all });
    },
    onError: (error) => {
      handleMutationError(error);
    },
  });

  const selectProgramDayMutation = useMutation({
    mutationFn: (day: number) =>
      updateUserSettings({
        activeProgramDay: day,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.userSettings.all });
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
