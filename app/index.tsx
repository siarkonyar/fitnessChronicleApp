import MyIcon from "@/components/LogoIcon";
import { Colors } from "@/constants/Colors";
import { queryKeys } from "@/constants/QueryKeys";
import { useAuth } from "@/context/AuthContext";
import { useConnectivity } from "@/context/ConnectivityContext";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import {
  getExerciseLogByDate,
  getExerciseLogsByMonth,
} from "@/lib/firebase/exercise";
import {
  getAllLabels,
  getAllLabelsFromMonth,
  getLabelAsignmentByDate,
} from "@/lib/firebase/label";
import { updateStreak } from "@/lib/firebase/streaks";
import { WAITS_FOR_CONNECTION } from "@/lib/offlineMutations";
import { getSignedInRoute } from "@/lib/startRoute";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Redirect, type Href } from "expo-router";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";

export default function App() {
  const theme = useColorScheme() ?? "light";
  const { isAuthenticated, authLoading } = useAuth();
  const { handleQueryError, handleMutationError } = useServerErrorHandler();
  const { isOnline } = useConnectivity();

  const queryClient = useQueryClient();

  const [signedInRoute, setSignedInRoute] = useState<Href | null>(null);

  const { mutate: checkStreak } = useMutation({
    mutationFn: updateStreak,
    meta: WAITS_FOR_CONNECTION,
    onError: (error) => {
      handleMutationError(error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.streak.all,
      });
    },
  });

  // Warm critical queries during splash
  useEffect(() => {
    const today = new Date().toLocaleDateString("en-CA");
    const visibleMonth = today.slice(0, 7);

    // Skip prefetching if offline to avoid noisy alerts on splash
    if (isAuthenticated && isOnline) {
      Promise.all([
        queryClient.prefetchQuery({
          queryKey: queryKeys.exerciseLogs.byMonth(visibleMonth),
          queryFn: () => getExerciseLogsByMonth(visibleMonth),
        }),
        queryClient.prefetchQuery({
          queryKey: queryKeys.labelAssignments.byMonth(visibleMonth),
          queryFn: () => getAllLabelsFromMonth(visibleMonth),
        }),
        queryClient.prefetchQuery({
          queryKey: queryKeys.exerciseLogs.byDate(today),
          queryFn: () => getExerciseLogByDate(today),
        }),
        queryClient.prefetchQuery({
          queryKey: queryKeys.labelAssignments.byDate(today),
          queryFn: () => getLabelAsignmentByDate(today),
        }),
        queryClient.prefetchQuery({
          queryKey: queryKeys.labels.all,
          queryFn: () => getAllLabels(),
        }),
      ]).catch((error) => {
        // Handle prefetch errors with offline redirection
        handleQueryError(error);
      });
    }
  }, [authLoading, isAuthenticated, isOnline, queryClient, handleQueryError]);

  useEffect(() => {
    if (!isAuthenticated) return;

    let isActive = true;
    void getSignedInRoute().then((route) => {
      if (isActive) setSignedInRoute(route);
    });
    return () => {
      isActive = false;
    };
  }, [isAuthenticated]);

  // Once per launch. Depend on `mutate` alone: the mutation object is new on
  // every render, so depending on it would send the update again and again.
  useEffect(() => {
    if (isAuthenticated) checkStreak(new Date());
  }, [isAuthenticated, checkStreak]);

  const route = isAuthenticated ? signedInRoute : "/signin";

  // At launch the native splash covers this logo. It shows if that splash
  // reaches its time limit, or when Developer Tools replays this screen.
  return (
    <View
      style={{ backgroundColor: Colors[theme].background }}
      className="w-full h-full flex-1 justify-center items-center"
    >
      <View testID="splash-logo">
        <MyIcon size={128} color={Colors[theme].highlight} />
      </View>
      {route && <Redirect href={route} />}
    </View>
  );
}
