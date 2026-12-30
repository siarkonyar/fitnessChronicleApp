import CalendarDayCell from "@/components/calendar/CalendarDayCell";
import ExerciseLogByDate from "@/components/calendar/ExerciseLogByDate";
import { GlassTitle } from "@/components/ui/GlassHeader";
import { GlassPage } from "@/components/ui/GlassPage";
import {
  SkeletonMode,
  useLoadingAnnouncement,
  useSkeletonPulse,
} from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useDragSignal } from "@/hooks/useDragSignal";
import { useFirstLoad } from "@/hooks/useFirstLoad";
import { useGlassHeader } from "@/hooks/useGlassHeader";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import {
  exerciseLogsByDateQuery,
  exerciseLogsByMonthQuery,
} from "@/lib/queries/exercise";
import {
  labelAssignmentByDateQuery,
  labelAssignmentsByMonthQuery,
  labelsQuery,
} from "@/lib/queries/label";
import { useQuery } from "@tanstack/react-query";
import { useScrollToTop } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  RefreshControl,
  ScrollView,
  type ScrollViewInstance,
} from "react-native";
import { Calendar } from "react-native-calendars";

/** Between the header and the calendar. */
const TOP_GAP = 16;

export default function CalendarScreen() {
  const today = new Date().toLocaleDateString("en-CA");
  const [selectedDate, setSelectedDate] = useState(today);
  const [visibleMonth, setVisibleMonth] = useState(today.slice(0, 7));
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const dragSignal = useDragSignal();
  const header = useGlassHeader();
  useScrollToTop(scrollRef);
  const theme = useColorScheme() ?? "light";
  const { handleQueryError } = useServerErrorHandler();

  // When the date rolls over while this screen stays mounted, select the new
  // today. Done while rendering, as React recommends for state that follows a
  // changing value, rather than in an effect.
  // TODO: make this work: it only runs when the screen happens to re-render
  // after midnight.
  const [selectionDay, setSelectionDay] = useState(today);
  if (today !== selectionDay) {
    setSelectionDay(today);
    setSelectedDate(today);
  }

  const {
    data: exerciseData,
    isLoading: logsLoading,
    error: logsError,
  } = useQuery(exerciseLogsByMonthQuery(visibleMonth));

  const exerciseUniqueDates = exerciseData?.uniqueDates;

  const {
    data: labels,
    isLoading: labelsLoading,
    error: labelsError,
  } = useQuery(labelAssignmentsByMonthQuery(visibleMonth));

  const {
    data: labelDefinitions,
    isLoading: labelDefinitionsLoading,
    error: labelDefinitionsError,
  } = useQuery(labelsQuery());

  const isGridLoading = logsLoading || labelsLoading || labelDefinitionsLoading;
  const isDayLoading = useFirstLoad([
    exerciseLogsByDateQuery(selectedDate),
    labelAssignmentByDateQuery(selectedDate),
  ]);

  // The whole page is a skeleton only until it has appeared once. Later, a new
  // month or day covers just its own part, so the month arrows stay usable.
  const [hasAppeared, setHasAppeared] = useState(false);
  const isPageLoading = !hasAppeared && (isGridLoading || isDayLoading);
  if (!hasAppeared && !isPageLoading) setHasAppeared(true);

  const isOnlyGridLoading = isGridLoading && !isPageLoading;
  const gridPulse = useSkeletonPulse(isOnlyGridLoading);
  useLoadingAnnouncement(isOnlyGridLoading);

  useEffect(() => {
    if (logsError) {
      handleQueryError(logsError);
    } else if (labelsError) {
      handleQueryError(labelsError);
    } else if (labelDefinitionsError) {
      handleQueryError(labelDefinitionsError);
    }
  }, [logsError, labelsError, labelDefinitionsError, handleQueryError]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };

  const labelFor = (date: string) => {
    const labelId = labels?.find((log) => log.date === date)?.labelId;
    return labelDefinitions?.find((l) => l.id === labelId)?.label;
  };

  // The library draws its own header, so while loading its words and arrows
  // take the block colour instead of becoming blocks.
  const headerColor = (color: string) =>
    isPageLoading ? Colors[theme].skeleton : color;

  return (
    <GlassPage
      header={<GlassTitle>Calendar</GlassTitle>}
      tone="highlight"
      onHeaderHeight={header.onHeightChange}
      loading={isPageLoading}
    >
      <ScrollView
        {...header.scrollProps}
        ref={scrollRef}
        onScrollBeginDrag={dragSignal.emit}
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
        <Calendar
          // The library reads its theme only when it mounts.
          key={`${theme}-${isPageLoading}`}
          current={visibleMonth}
          onMonthChange={(month) => {
            const newMonth = `${month.year}-${String(month.month).padStart(2, "0")}`;
            setVisibleMonth(newMonth);
          }}
          dayComponent={({ date, state }) => {
            if (!date) return null;

            return (
              <Animated.View
                style={{ opacity: gridPulse }}
                accessibilityElementsHidden={isGridLoading}
                importantForAccessibility={
                  isGridLoading ? "no-hide-descendants" : "auto"
                }
              >
                <SkeletonMode loading={isGridLoading}>
                  <CalendarDayCell
                    day={date.day}
                    label={labelFor(date.dateString)}
                    isMarked={
                      exerciseUniqueDates?.includes(date.dateString) ?? false
                    }
                    isToday={date.dateString === today}
                    isSelected={date.dateString === selectedDate}
                    isOutsideMonth={state === "disabled"}
                    onPress={() => setSelectedDate(date.dateString)}
                  />
                </SkeletonMode>
              </Animated.View>
            );
          }}
          theme={
            {
              backgroundColor: Colors[theme].background,
              calendarBackground: Colors[theme].background,
              textSectionTitleColor: headerColor(Colors[theme].text),
              selectedDayBackgroundColor: Colors[theme].tint,
              selectedDayTextColor: Colors[theme].cardBackground,
              todayTextColor: Colors[theme].highlight,
              dayTextColor: Colors[theme].text,
              textDisabledColor: Colors[theme].mutedText,
              arrowColor: headerColor(Colors[theme].tint),
              monthTextColor: headerColor(Colors[theme].text),
              indicatorColor: Colors[theme].tint,
              textDayFontFamily: "monospace",
              textMonthFontFamily: "monospace",
              textDayHeaderFontFamily: "monospace",
            } as any
          }
        />

        <ExerciseLogByDate
          selectedDate={selectedDate}
          scrollRef={scrollRef}
          dragSignal={dragSignal}
          coveredTop={header.height}
        />
      </ScrollView>
    </GlassPage>
  );
}
