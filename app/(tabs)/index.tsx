import { Button } from "@/components/Button";
import Card from "@/components/Card";
import TodayLabelCard from "@/components/cards/TodayLabelCard";
import ChooseProgram from "@/components/ChooseProgram";
import ChooseProgramDay from "@/components/ChooseProgramDay";
import StreakDisplay from "@/components/display/StreakDisplay";
import GetExerciseCard from "@/components/exercise/GetExerciseCard";
import MyIcon from "@/components/LogoIcon";
import ShareDayModal, {
  ShareDayModalRef,
} from "@/components/modals/ShareDayModal";
import ShareWorkoutButton from "@/components/ShareWorkoutButton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { SkeletonScope, useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { SAMPLE_EXERCISE_LOGS } from "@/constants/skeletonSamples";
import { useActiveProgramContext } from "@/context/ActiveProgramContext";
import { useAuth } from "@/context/AuthContext";
import { useDragSignal } from "@/hooks/useDragSignal";
import { useFirstLoad } from "@/hooks/useFirstLoad";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { timestampToMillis } from "@/lib/dateUtils";
import { exerciseLogsByDateQuery } from "@/lib/queries/exercise";
import { labelAssignmentByDateQuery } from "@/lib/queries/label";
import { streakQuery } from "@/lib/queries/streak";
import { useQuery } from "@tanstack/react-query";
import { router, useScrollToTop } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

/** The faint circles in the corners of the training card. */
function CardGlow() {
  const theme = useColorScheme() ?? "light";
  const skeletonColor = useSkeletonBlock()?.backgroundColor;

  return (
    <View
      pointerEvents="none"
      className="absolute inset-0 overflow-hidden rounded-3xl"
    >
      <View
        pointerEvents="none"
        className="absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-10"
        style={{ backgroundColor: skeletonColor ?? Colors[theme].highlight }}
      />
      <View
        pointerEvents="none"
        className="absolute -left-14 -bottom-14 h-32 w-32 rounded-full opacity-10"
        style={{ backgroundColor: skeletonColor ?? Colors[theme].secondary }}
      />
    </View>
  );
}

export default function HomeScreen() {
  const theme = useColorScheme() ?? "light";
  const today = new Date().toLocaleDateString("en-CA");
  const readableDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
  const insets = useSafeAreaInsets();
  const { handleQueryError } = useServerErrorHandler();
  const [refreshing, setRefreshing] = useState(false);
  const shareDayModalRef = useRef<ShareDayModalRef>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const dragSignal = useDragSignal();
  // The system scrolls the other tabs to the top when their tab is tapped
  // again, but it does not find this scroll view below the header.
  useScrollToTop(scrollRef);
  const { activeProgram, isLoading: isProgramLoading } =
    useActiveProgramContext();
  const { user } = useAuth();

  const todayLogs = exerciseLogsByDateQuery(today);
  const { data, isLoading: isLogsLoading, error } = useQuery(todayLogs);
  const logs = isLogsLoading ? SAMPLE_EXERCISE_LOGS : data;

  const isFirstLoad = useFirstLoad([
    todayLogs,
    streakQuery(user?.uid),
    labelAssignmentByDateQuery(today),
  ]);
  const isPageLoading = isFirstLoad || isProgramLoading;

  useEffect(() => {
    if (error) {
      handleQueryError(error);
    }
  }, [error, handleQueryError]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };

  const handleNavigateToExercise = () => {
    router.push("/(screens)/logExercise");
  };

  return (
    <SafeAreaView
      edges={["top"]}
      className="flex-1"
      style={{ backgroundColor: Colors[theme].background }}
    >
      <SkeletonScope loading={isPageLoading} fill>
        <View className="px-4 pt-2">
          <View
            className="mb-2 flex-row items-center justify-between"
            style={{ paddingTop: insets.top > 0 ? 0 : 12 }}
          >
            <View className="flex-1 pr-4">
              <View className="flex-row items-center">
                <MyIcon size={32} color={Colors[theme].highlight} />
                <ThemedText
                  lightColor={Colors[theme].highlight}
                  darkColor={Colors[theme].highlight}
                  type="title"
                  className="ml-1"
                >
                  ercule
                </ThemedText>
              </View>
              <ThemedText className="text-sm opacity-70">
                {readableDate}
              </ThemedText>
            </View>
            <ChooseProgram />
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          onScrollBeginDrag={dragSignal.emit}
          className="flex-1"
          contentContainerClassName="pb-6"
          // Room for the tab bar. The system finds only a scroll view that is
          // the first child by itself, and this one has a header above it.
          contentInsetAdjustmentBehavior="automatic"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors[theme].highlight]}
              tintColor={Colors[theme].highlight}
            />
          }
        >
          <View className="px-4 pt-2">
            <StreakDisplay />

            {/* The share button's bubble reaches out of this card. */}
            <Card className="overflow-visible">
              <CardGlow />
              <View className="z-10 flex-row items-center justify-between mb-4">
                <View className="flex-1 pr-3">
                  <ThemedText type="label">Training dashboard</ThemedText>
                  <ThemedText type="subtitle">Log the work</ThemedText>
                </View>
                {logs && logs.length > 0 && (
                  <ShareWorkoutButton
                    scrollRef={scrollRef}
                    dragSignal={dragSignal}
                    onPress={() => shareDayModalRef.current?.present()}
                  />
                )}
              </View>
              {logs && logs.length > 0 ? (
                <ThemedView>
                  {[...logs]
                    .sort(
                      (a, b) =>
                        timestampToMillis(a.createdAt) -
                        timestampToMillis(b.createdAt),
                    )
                    .map((log, index) => (
                      <GetExerciseCard
                        key={index}
                        exercise={log}
                        index={index}
                        deletable
                        editable
                      />
                    ))}
                </ThemedView>
              ) : (
                <></>
              )}
              <View className="mt-4 flex-row items-center gap-3">
                <View className="flex-1">
                  <Button type="primary" onPress={handleNavigateToExercise}>
                    Log Exercise
                  </Button>
                </View>
              </View>
            </Card>

            {activeProgram || isProgramLoading ? <ChooseProgramDay /> : null}

            <TodayLabelCard />
          </View>
        </ScrollView>
      </SkeletonScope>
      {!isLogsLoading && logs && logs.length > 0 && (
        <ShareDayModal ref={shareDayModalRef} logs={logs} date={today} />
      )}
    </SafeAreaView>
  );
}
