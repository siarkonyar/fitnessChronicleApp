import Card from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { MaterialIcons } from "@/components/ui/Icons";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import SubscriptionBadge from "@/components/ui/SubscriptionBadge";
import { Colors } from "@/constants/Colors";
import { SAMPLE_USER_PROFILE } from "@/constants/skeletonSamples";
import { useAuth } from "@/context/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { genderLabel } from "@/lib/profile";
import { userProfileQuery } from "@/lib/queries/user";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React from "react";
import { Image, TouchableOpacity, View } from "react-native";

function calculateAge(birthday: string): number {
  const today = new Date();
  const birth = new Date(birthday);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

/** Photo, plan badge, name and personal details at the top of Profile. */
export default function ProfileHeader() {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  // Tinting the photo in its own background colour turns it into a disc.
  const photoBlock = block && {
    backgroundColor: block.backgroundColor,
    borderColor: block.borderColor,
    tintColor: block.backgroundColor,
  };
  const { user } = useAuth();
  const { data, isLoading } = useQuery(userProfileQuery());
  const profile = isLoading ? SAMPLE_USER_PROFILE : data;

  return (
    <>
      {/* Profile Picture positioned to overlap card top border */}
      <View className="items-center mb-4" style={{ marginTop: 24 }}>
        <ThemedView style={{ position: "absolute", top: -24, zIndex: 10 }}>
          {user?.photoURL ? (
            <ThemedView>
              <Image
                source={{ uri: user.photoURL }}
                className="w-24 h-24 rounded-full"
                style={[
                  {
                    borderWidth: 3,
                    borderColor: Colors[theme].highlight,
                    backgroundColor: Colors[theme].transparent,
                  },
                  photoBlock,
                ]}
              />
            </ThemedView>
          ) : (
            <View
              className="w-24 h-24 rounded-full items-center justify-center"
              style={[
                {
                  backgroundColor: Colors[theme].highlight + "20",
                  borderWidth: 3,
                  borderColor: Colors[theme].highlight,
                },
                block,
              ]}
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
                  style={[
                    { backgroundColor: Colors[theme].inputBackground },
                    block,
                  ]}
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
                  style={[
                    { backgroundColor: Colors[theme].inputBackground },
                    block,
                  ]}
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
    </>
  );
}
