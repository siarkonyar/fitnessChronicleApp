import ProfileHeader from "@/components/display/ProfileHeader";
import StreakDisplay from "@/components/display/StreakDisplay";
import ProgramList from "@/components/lists/ProgramList";
import UserLabelList from "@/components/lists/UserLabelList";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/context/AuthContext";
import { useFirstLoad } from "@/hooks/useFirstLoad";
import { labelsQuery } from "@/lib/queries/label";
import { programsQuery } from "@/lib/queries/program";
import { streakQuery } from "@/lib/queries/streak";
import { userProfileQuery } from "@/lib/queries/user";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Profile() {
  const [refreshing, setRefreshing] = useState(false);
  const theme = useColorScheme() ?? "light";
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [programsY, setProgramsY] = useState(0);
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const isPageLoading = useFirstLoad([
    userProfileQuery(),
    streakQuery(user?.uid),
    labelsQuery(),
    programsQuery(),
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
      <ScrollView
        contentContainerClassName="px-4 py-6"
        // Room for the tab bar on iOS. Not the automatic inset the other tabs
        // use: scrollTo ignores that one and stops with the end under the bar.
        contentInsetAdjustmentBehavior="never"
        contentInset={{ bottom: insets.bottom }}
        // Room for the keyboard while a label is edited, whose button then
        // takes one tap.
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        ref={scrollRef}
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

        <UserLabelList />

        {/* Marks where the programs start. A skeleton's lists are not the
            user's, so the new key measures again once the real ones are in. */}
        <View
          key={isPageLoading ? "skeleton" : "loaded"}
          testID="programs-start"
          onLayout={(event: LayoutChangeEvent) => {
            if (!isPageLoading) setProgramsY(event.nativeEvent.layout.y);
          }}
        />
        <ProgramList />
      </ScrollView>
    </SkeletonScope>
  );
}
