import { Button } from "@/components/Button";
import Card from "@/components/Card";
import TodayLabelCard from "@/components/cards/TodayLabelCard";
import ChooseProgram from "@/components/ChooseProgram";
import ChooseProgramDay from "@/components/ChooseProgramDay";
import StreakDisplay from "@/components/display/StreakDisplay";
import ExerciseCard from "@/components/exercise/ExerciseCard";
import ShareDayModal, {
  ShareDayModalRef,
} from "@/components/modals/ShareDayModal";
import ShareWorkoutButton from "@/components/ShareWorkoutButton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { GlassTitle, TITLE_HEIGHT } from "@/components/ui/GlassHeader";
import { GlassPage } from "@/components/ui/GlassPage";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { SAMPLE_EXERCISE_LOGS } from "@/constants/skeletonSamples";
import { useActiveProgramContext } from "@/context/ActiveProgramContext";
import { useAuth } from "@/context/AuthContext";
import { useDragSignal } from "@/hooks/useDragSignal";
import { useFirstLoad } from "@/hooks/useFirstLoad";
import { useGlassHeader } from "@/hooks/useGlassHeader";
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

/** The date's `leading-[18px]`, at the normal text size. */
const DATE_HEIGHT = 18;
/** Between the header and the page's first card. */
const TOP_GAP = 20;

/** The logo beside the title does not shrink with small text. */
const headerRows = (fontScale: number) =>
  TITLE_HEIGHT * Math.max(1, fontScale) + DATE_HEIGHT * fontScale;

function HomeHeader() {
  const theme = useColorScheme() ?? "light";
  const readableDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <View className="flex-row items-center justify-between gap-[12px]">
      <View className="flex-1">
        <GlassTitle hasLogo accessibilityLabel="Hercule">
          ercule
        </GlassTitle>
        <SkeletonText
          className="text-sm leading-[18px]"
          style={{ color: Colors[theme].mutedText }}
        >
          {readableDate}
        </SkeletonText>
      </View>
      <ChooseProgram />
    </View>
  );
}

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
  const { handleQueryError } = useServerErrorHandler();
  const [refreshing, setRefreshing] = useState(false);
  const shareDayModalRef = useRef<ShareDayModalRef>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const dragSignal = useDragSignal();
  const header = useGlassHeader({ rowsHeight: headerRows });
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
    <>
      <GlassPage
        header={<HomeHeader />}
        onHeaderHeight={header.onHeightChange}
        loading={isPageLoading}
      >
        <ScrollView
          {...header.scrollProps}
          ref={scrollRef}
          onScrollBeginDrag={dragSignal.emit}
          className="flex-1"
          contentContainerClassName="pb-6"
          contentContainerStyle={{ paddingTop: header.height + TOP_GAP }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors[theme].highlight]}
              tintColor={Colors[theme].highlight}
              progressViewOffset={header.height}
            />
          }
        >
          <View className="px-4">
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
                    coveredTop={header.height}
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
                      <ExerciseCard
                        key={index}
                        exercise={log}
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
      </GlassPage>
      {!isLogsLoading && logs && logs.length > 0 && (
        <ShareDayModal ref={shareDayModalRef} logs={logs} date={today} />
      )}
    </>
  );
}
