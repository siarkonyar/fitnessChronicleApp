import ProfileHeader from "@/components/display/ProfileHeader";
import StreakDisplay from "@/components/display/StreakDisplay";
import ProgramList from "@/components/lists/ProgramList";
import UserLabelList from "@/components/lists/UserLabelList";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useActiveProgramContext } from "@/context/ActiveProgramContext";
import { useAuth } from "@/context/AuthContext";
import { useFirstLoad } from "@/hooks/useFirstLoad";
import { useKeepInView } from "@/hooks/useKeepInView";
import { labelsQuery } from "@/lib/queries/label";
import { programsQuery } from "@/lib/queries/program";
import { streakQuery } from "@/lib/queries/streak";
import { userProfileQuery, userSettingsQuery } from "@/lib/queries/user";
import { router, useLocalSearchParams } from "expo-router";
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

export default function Profile() {
  const [refreshing, setRefreshing] = useState(false);
  const theme = useColorScheme() ?? "light";
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [programsY, setProgramsY] = useState(0);
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { activeProgram, programDay } = useActiveProgramContext();
  const { keep, onLayout } = useKeepInView(scrollRef, {
    bottomInset: insets.bottom,
    isKeyboardOver: true,
  });
  /** How far down the screen this page starts, below the header. */
  const [pageTop, setPageTop] = useState(0);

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

    scrollRef.current?.scrollTo({ y: programsY, animated: true });
    router.setParams({ scrollTo: "" });
  }, [scrollTo, programsY, isPageLoading]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };
  return (
    <SkeletonScope loading={isPageLoading} fill>
      {/* Room for the keyboard while a label is edited. iOS makes it in the
          scroll view; Android needs a shorter page. */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        enabled={!isIos}
        keyboardVerticalOffset={pageTop}
      >
        <ScrollView
          contentContainerClassName="px-4 py-6"
          // Room for the tab bar on iOS. Not the automatic inset the other tabs
          // use: scrollTo ignores that one and stops with the end under the bar.
          contentInsetAdjustmentBehavior="never"
          contentInset={{ bottom: insets.bottom }}
          automaticallyAdjustKeyboardInsets={isIos}
          // The button of a label's editor takes one tap with the keyboard up.
          keyboardShouldPersistTaps="handled"
          ref={scrollRef}
          onLayout={(event: LayoutChangeEvent) => {
            onLayout(event);
            scrollRef.current?.measureInWindow((_x, y) => setPageTop(y));
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors[theme].highlight]} // Android
              tintColor={Colors[theme].highlight} // iOS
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
    </SkeletonScope>
  );
}
