import ProfileHeader from "@/components/display/ProfileHeader";
import StreakDisplay from "@/components/display/StreakDisplay";
import ProgramList from "@/components/lists/ProgramList";
import UserLabelList from "@/components/lists/UserLabelList";
import { GlassTitle } from "@/components/ui/GlassHeader";
import { GlassPage } from "@/components/ui/GlassPage";
import { Colors } from "@/constants/Colors";
import { useActiveProgramContext } from "@/context/ActiveProgramContext";
import { useAuth } from "@/context/AuthContext";
import { useFirstLoad } from "@/hooks/useFirstLoad";
import { useGlassHeader } from "@/hooks/useGlassHeader";
import { useKeepInView } from "@/hooks/useKeepInView";
import { labelsQuery } from "@/lib/queries/label";
import { programsQuery } from "@/lib/queries/program";
import { streakQuery } from "@/lib/queries/streak";
import { userProfileQuery, userSettingsQuery } from "@/lib/queries/user";
import { router, useLocalSearchParams, useScrollToTop } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Platform,
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const isIos = Platform.OS === "ios";
/** Between the header and the page's first card, as much as `pb-6` below. */
const TOP_GAP = 21;

export default function Profile() {
  const [refreshing, setRefreshing] = useState(false);
  const theme = useColorScheme() ?? "light";
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [programsY, setProgramsY] = useState(0);
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { activeProgram, programDay } = useActiveProgramContext();
  const header = useGlassHeader();
  const headerHeight = header.height;
  useScrollToTop(scrollRef);
  const { keep, onLayout } = useKeepInView(scrollRef, {
    topInset: headerHeight,
    bottomInset: insets.bottom,
    isKeyboardOver: true,
  });

  const isPageLoading = useFirstLoad([
    userProfileQuery(),
    streakQuery(user?.uid),
    labelsQuery(),
    programsQuery(),
    // They name the program that is marked in the list.
    userSettingsQuery(),
  ]);

  const { scrollTo } = useLocalSearchParams<{ scrollTo?: string }>();

  useEffect(() => {
    if (scrollTo !== "programs" || programsY === 0 || isPageLoading) return;

    scrollRef.current?.scrollTo({
      y: Math.max(0, programsY - headerHeight),
      animated: true,
    });
    router.setParams({ scrollTo: "" });
  }, [scrollTo, programsY, headerHeight, isPageLoading]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };
  return (
    <GlassPage
      header={<GlassTitle>Profile</GlassTitle>}
      onHeaderHeight={header.onHeightChange}
      loading={isPageLoading}
    >
      {/* Room for the keyboard while a label is edited. iOS makes it in the
          scroll view; Android needs a shorter page. */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        enabled={!isIos}
      >
        <ScrollView
          {...header.scrollProps}
          contentContainerClassName="px-4 pb-6"
          contentContainerStyle={{ paddingTop: headerHeight + TOP_GAP }}
          automaticallyAdjustKeyboardInsets={isIos}
          // The button of a label's editor takes one tap with the keyboard up.
          keyboardShouldPersistTaps="handled"
          ref={scrollRef}
          onLayout={onLayout}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors[theme].highlight]} // Android
              tintColor={Colors[theme].highlight} // iOS
              progressViewOffset={headerHeight}
            />
          }
        >
          <ProfileHeader />

          <StreakDisplay />

          {/* <WeightDisplay /> */}

          <UserLabelList keepInView={keep} />

          {/* Marks where the programs start. A skeleton's lists are not the
              user's, so the new key measures again once the real ones are in. */}
          <View
            key={isPageLoading ? "skeleton" : "loaded"}
            testID="programs-start"
            onLayout={(event: LayoutChangeEvent) => {
              if (!isPageLoading) setProgramsY(event.nativeEvent.layout.y);
            }}
          />
          <ProgramList
            activeProgramId={activeProgram?.id}
            currentDay={programDay}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </GlassPage>
  );
}
