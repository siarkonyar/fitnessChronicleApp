import Card from "@/components/Card";
import StreakDisplay from "@/components/display/StreakDisplay";
import ProgramList from "@/components/lists/ProgramList";
import UserLabelList from "@/components/lists/UserLabelList";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import SubscriptionBadge from "@/components/ui/SubscriptionBadge";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/context/AuthContext";
import { getUserProfile } from "@/lib/firebase/user";
import { genderLabel } from "@/lib/profile";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  LayoutChangeEvent,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";

function calculateAge(birthday: string): number {
  const today = new Date();
  const birth = new Date(birthday);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

export default function Profile() {
  const [refreshing, setRefreshing] = useState(false);
  const theme = useColorScheme() ?? "light";
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [programsY, setProgramsY] = useState(0);
  const { user } = useAuth();

  const { scrollTo } = useLocalSearchParams<{ scrollTo?: string }>();

  useEffect(() => {
    if (scrollTo !== "programs" || programsY === 0) return;

    scrollRef.current?.scrollTo({ y: programsY, animated: true });
    router.setParams({ scrollTo: "" });
  }, [scrollTo, programsY]);

  const { data: profile } = useQuery({
    queryKey: ["userProfile"],
    queryFn: getUserProfile,
  });

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };
  return (
    <ScrollView
      className="px-4 py-6"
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
      {/* Profile Picture positioned to overlap card top border */}
      <View className="items-center mb-4" style={{ marginTop: 24 }}>
        <ThemedView style={{ position: "absolute", top: -24, zIndex: 10 }}>
          {user?.photoURL ? (
            <ThemedView>
              <Image
                source={{ uri: user.photoURL }}
                className="w-24 h-24 rounded-full"
                style={{
                  borderWidth: 3,
                  borderColor: Colors[theme].highlight,
                  backgroundColor: Colors[theme].transparent,
                }}
              />
            </ThemedView>
          ) : (
            <View
              className="w-24 h-24 rounded-full items-center justify-center"
              style={{
                backgroundColor: Colors[theme].highlight + "20",
                borderWidth: 3,
                borderColor: Colors[theme].highlight,
              }}
            >
              <MaterialIcons
                name="person"
                size={48}
                color={Colors[theme].highlight}
              />
            </View>
          )}
        </ThemedView>
      </View>

      <Card className="mb-4">
        <SubscriptionBadge className="absolute top-3 left-3 z-20" />
        <TouchableOpacity
          onPress={() => router.push("/settings")}
          style={{ position: "absolute", top: 12, right: 12, zIndex: 20 }}
          hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
        >
          <MaterialIcons name="settings" size={22} color={Colors[theme].icon} />
        </TouchableOpacity>
        <View className="items-center py-4" style={{ paddingTop: 60 }}>
          <ThemedText type="defaultSemiBold" className="mb-1 text-center">
            {user?.displayName || "User"}
          </ThemedText>
          {user?.email && (
            <ThemedText
              className="text-center opacity-70"
              style={{
                marginBottom: profile?.birthday || profile?.gender ? 10 : 16,
              }}
            >
              {user.email}
            </ThemedText>
          )}
          {(profile?.birthday || profile?.gender) && (
            <View className="flex-row gap-2 justify-center mb-4">
              {profile.birthday && (
                <View
                  className="px-3 py-1 rounded-full"
                  style={{ backgroundColor: Colors[theme].inputBackground }}
                >
                  <ThemedText
                    lightColor={Colors.light.mutedText}
                    darkColor={Colors.dark.mutedText}
                  >
                    {calculateAge(profile.birthday)} yrs
                  </ThemedText>
                </View>
              )}
              {profile.gender && (
                <View
                  className="px-3 py-1 rounded-full"
                  style={{ backgroundColor: Colors[theme].inputBackground }}
                >
                  <ThemedText
                    lightColor={Colors.light.mutedText}
                    darkColor={Colors.dark.mutedText}
                  >
                    {genderLabel(profile.gender)}
                  </ThemedText>
                </View>
              )}
            </View>
          )}
        </View>
      </Card>

      <StreakDisplay />

      {/* <WeightDisplay /> */}

      <UserLabelList labelOnPress={() => {}} />

      <View
        onLayout={(event: LayoutChangeEvent) => {
          setProgramsY(event.nativeEvent.layout.y);
        }}
      >
        <ProgramList />
      </View>
    </ScrollView>
  );
}
