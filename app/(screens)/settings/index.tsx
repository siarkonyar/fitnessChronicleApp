import PlanUsageCard from "@/components/cards/PlanUsageCard";
import ThemedBottomSheetModal from "@/components/ThemedBottomSheetModal";
import { ThemedText } from "@/components/ThemedText";
import { ThemedTextInput } from "@/components/ThemedTextInput";
import { ThemedView } from "@/components/ThemedView";
import { IconBox } from "@/components/ui/IconBox";
import { IconButton } from "@/components/ui/IconButton";
import { MaterialIcons } from "@/components/ui/Icons";
import { RowDivider } from "@/components/ui/RowDivider";
import { SectionCard } from "@/components/ui/SectionCard";
import { SkeletonScope, useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { ThemedSwitch } from "@/components/ui/ThemedSwitch";
import { Colors } from "@/constants/Colors";
import { SAMPLE_USER_PROFILE } from "@/constants/skeletonSamples";
import { queryKeys } from "@/constants/QueryKeys";
import { useAuth } from "@/context/AuthContext";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { logEvent } from "@/lib/analytics/client";
import { setAnalyticsConsent } from "@/lib/analytics/consent";
import { isPendingExercisesKey } from "@/lib/pendingExercises";
import { updateUserProfile } from "@/lib/firebase/user";
import { userProfileQuery, userSettingsQuery } from "@/lib/queries/user";
import {
  getDefaultMeasurement,
  getDefaultRepType,
  getHapticsEnabled,
  saveDefaultMeasurement,
  saveDefaultRepType,
  saveHapticsEnabled,
} from "@/lib/offlineStorage";
import { OfflineError } from "@/lib/offlineMutations";
import {
  GENDER_OPTIONS,
  formatDisplayBirthday,
  genderLabel,
  toIsoBirthday,
  validateBirthday,
  type GenderValue,
} from "@/lib/profile";
import { BottomSheetModal, BottomSheetView } from "@gorhom/bottom-sheet";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import * as Updates from "expo-updates";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  TouchableOpacity,
  View,
  type TextInputInstance,
} from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * A field in a row has no line height: iOS puts the text at the bottom of the
 * line, below the icon beside it. "text-base" brings one.
 */
const DATE_PART_CLASS_NAME =
  "text-[16px] text-center border-b px-0 pt-[3px] pb-[2px]";

/** Its own component so that it sits inside the page's skeleton scope. */
function MeasurementPill({ measurement }: { measurement: "kg" | "lbs" }) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();

  return (
    <View
      className="rounded-md px-2.5 py-[3px]"
      style={[{ backgroundColor: Colors[theme].highlight + "22" }, block]}
    >
      <ThemedText
        className="font-semibold text-[13px]"
        style={{ color: Colors[theme].highlight }}
      >
        {measurement === "kg" ? "Kg" : "Lbs"}
      </ThemedText>
    </View>
  );
}

export default function Settings() {
  const theme = useColorScheme() ?? "light";
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { handleMutationError } = useServerErrorHandler();
  const { refreshUser, signOut } = useAuth();

  const { data, isLoading: isProfileLoading } = useQuery(userProfileQuery());
  const profile = isProfileLoading ? SAMPLE_USER_PROFILE : data;

  const [name, setName] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);

  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [isEditingBirthday, setIsEditingBirthday] = useState(false);
  const [birthdayError, setBirthdayError] = useState<string | null>(null);

  const monthRef = useRef<TextInputInstance>(null);
  const yearRef = useRef<TextInputInstance>(null);

  const genderSheetRef = useRef<BottomSheetModal>(null);

  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [defaultFixedReps, setDefaultFixedReps] = useState(false);
  const [defaultMeasurement, setDefaultMeasurement] = useState<"kg" | "lbs">(
    "kg",
  );

  useEffect(() => {
    getHapticsEnabled().then(setHapticsEnabled);
    getDefaultRepType().then(setDefaultFixedReps);
    getDefaultMeasurement().then(setDefaultMeasurement);
  }, []);

  const handleHapticsToggle = async (value: boolean) => {
    setHapticsEnabled(value);
    logEvent("settings_changed", { setting: "haptics", value: String(value) });
    // The tab bar reads it on every tap.
    await saveHapticsEnabled(value);
  };

  const handleDefaultRepTypeToggle = async (value: boolean) => {
    setDefaultFixedReps(value);
    logEvent("settings_changed", {
      setting: "fixed_reps",
      value: String(value),
    });
    await saveDefaultRepType(value);
  };

  const handleDefaultMeasurementChange = async (value: "kg" | "lbs") => {
    setDefaultMeasurement(value);
    logEvent("settings_changed", { setting: "measurement", value });
    await saveDefaultMeasurement(value);
  };

  // Firestore-backed, unlike the three preferences above — the choice has to
  // follow the user to their other devices, and the server needs to see it
  // change so it can write the consent record.
  const { data: userSettings, isLoading: isSettingsLoading } =
    useQuery(userSettingsQuery());
  const isPageLoading = isProfileLoading || isSettingsLoading;

  // Nothing stored means never asked, and never asked is not permission. Must
  // match DEFAULT_CONSENT in lib/analytics/consent.ts — if the two disagree,
  // this row shows a switch that contradicts what the SDK is actually doing.
  const analyticsEnabled = userSettings?.analyticsConsent ?? false;

  const handleAnalyticsToggle = (value: boolean) => {
    // Sent before collection is switched off, so an opt-out is the last thing
    // recorded rather than the one change that never gets reported.
    logEvent("settings_changed", {
      setting: "analytics_consent",
      value: String(value),
    });

    setAnalyticsConsent(value);

    // Moves the switch now. setAnalyticsConsent deliberately does not wait for
    // the server, so without this the row would snap back to the old value
    // until the query happened to refetch.
    queryClient.setQueryData(
      queryKeys.userSettings.all,
      (previous: typeof userSettings) =>
        previous ? { ...previous, analyticsConsent: value } : previous,
    );
  };

  const showSaveError = (error: Error) => {
    if (error instanceof OfflineError) handleMutationError(error);
    else Alert.alert("Error", "Failed to save. Please try again.");
  };

  const nameMutation = useMutation({
    mutationFn: updateUserProfile,
    onSuccess: async () => {
      await refreshUser();
      // The row shows the stored name outside edit mode, so leave edit mode
      // only once the profile has the new one.
      await queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      setIsEditingName(false);
    },
    onError: showSaveError,
  });

  const birthdayMutation = useMutation({
    mutationFn: updateUserProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      setIsEditingBirthday(false);
      setBirthdayError(null);
    },
    onError: showSaveError,
  });

  const genderMutation = useMutation({
    mutationFn: updateUserProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      genderSheetRef.current?.dismiss();
    },
    onError: showSaveError,
  });

  const handleSaveName = () => {
    nameMutation.mutate({ name: name.trim() || undefined });
  };

  // Each edit starts from the stored profile, so cancelling only has to leave
  // edit mode.
  const handleEditName = () => {
    setName(profile?.name ?? "");
    setIsEditingName(true);
  };

  const handleCancelName = () => {
    setIsEditingName(false);
  };

  const handleSaveBirthday = () => {
    const error = validateBirthday(birthDay, birthMonth, birthYear);
    if (error) {
      setBirthdayError(error);
      return;
    }
    birthdayMutation.mutate({
      birthday: toIsoBirthday(birthDay, birthMonth, birthYear),
    });
  };

  const handleEditBirthday = () => {
    if (profile?.birthday) {
      const [y, m, d] = profile.birthday.split("-");
      setBirthDay(d);
      setBirthMonth(m);
      setBirthYear(y);
    }
    setIsEditingBirthday(true);
  };

  const handleCancelBirthday = () => {
    setBirthdayError(null);
    setIsEditingBirthday(false);
  };

  const handleSelectGender = (value: GenderValue) => {
    genderMutation.mutate({ gender: value });
  };

  const handleSignout = async () => {
    try {
      await signOut();
      queryClient.clear();
      // Exercises that are not saved online yet wait for this account.
      const keys = await AsyncStorage.getAllKeys();
      await AsyncStorage.multiRemove(
        keys.filter((key) => !isPendingExercisesKey(key)),
      );
      if (Updates.reloadAsync) {
        await Updates.reloadAsync();
      } else {
        router.replace("/signin");
      }
    } catch (error) {
      console.error("Sign out error:", error);
      Alert.alert("Error", "Failed to sign out. Please try again.");
    }
  };

  return (
    <>
      <SkeletonScope loading={isPageLoading} fill>
        <ScrollView
          className="px-4"
          contentContainerStyle={{ paddingBottom: 48, paddingTop: 8 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Subscription ── */}
          <ThemedText type="label" className="mb-3 ml-2 mt-4">
            Subscription
          </ThemedText>

          <PlanUsageCard />

          {/* ── Profile ── */}
          <ThemedText type="label" className="mb-3 ml-2 mt-6">
            Profile
          </ThemedText>

          <SectionCard>
            {/* Name row */}
            <View className="flex-row items-center px-4 py-4">
              <IconBox name="person" color={Colors[theme].accentBlue} />
              {isEditingName ? (
                <>
                  <ThemedTextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Your name"
                    placeholderTextColor={Colors[theme].mutedText}
                    className="flex-1 text-[16px] p-0 ml-3"
                    maxLength={100}
                    returnKeyType="done"
                    onSubmitEditing={handleSaveName}
                    autoFocus
                  />
                  {nameMutation.isPending ? (
                    <ActivityIndicator
                      color={Colors[theme].accentBlue}
                      className="ml-2"
                    />
                  ) : (
                    <View className="flex-row -my-[6px] -mr-[12px] ml-2">
                      <IconButton icon="cancel" onPress={handleCancelName} />
                      <IconButton icon="save" onPress={handleSaveName} />
                    </View>
                  )}
                </>
              ) : (
                <>
                  <ThemedText className="flex-1 text-base ml-3">
                    Name
                  </ThemedText>
                  <ThemedText
                    className="text-base max-w-[160px]"
                    lightColor={Colors.light.mutedText}
                    darkColor={Colors.dark.mutedText}
                    numberOfLines={1}
                  >
                    {profile?.name || "Not set"}
                  </ThemedText>
                  <IconButton
                    icon="edit"
                    accessibilityLabel="Edit name"
                    className="-my-[6px] -mr-[13px]"
                    onPress={handleEditName}
                  />
                </>
              )}
            </View>

            <RowDivider />

            {/* Birthday row */}
            <View className="flex-row items-center px-4 py-4">
              <IconBox name="cake" color={Colors[theme].accentPurple} />
              {isEditingBirthday ? (
                <>
                  <View className="flex-1 flex-row items-center ml-3">
                    <ThemedTextInput
                      value={birthDay}
                      onChangeText={(text) => {
                        const numeric = text.replace(/\D/g, "").slice(0, 2);
                        setBirthDay(numeric);
                        setBirthdayError(null);
                        if (numeric.length === 2) monthRef.current?.focus();
                      }}
                      placeholder="DD"
                      placeholderTextColor={Colors[theme].mutedText}
                      className={`min-w-[32px] ${DATE_PART_CLASS_NAME}`}
                      style={{ borderBottomColor: Colors[theme].mutedText }}
                      keyboardType="number-pad"
                      maxLength={2}
                      autoFocus
                    />
                    <ThemedText
                      className="text-base mx-1"
                      lightColor={Colors.light.mutedText}
                      darkColor={Colors.dark.mutedText}
                    >
                      /
                    </ThemedText>
                    <ThemedTextInput
                      ref={monthRef}
                      value={birthMonth}
                      onChangeText={(text) => {
                        const numeric = text.replace(/\D/g, "").slice(0, 2);
                        setBirthMonth(numeric);
                        setBirthdayError(null);
                        if (numeric.length === 2) yearRef.current?.focus();
                      }}
                      placeholder="MM"
                      placeholderTextColor={Colors[theme].mutedText}
                      className={`min-w-[36px] ${DATE_PART_CLASS_NAME}`}
                      style={{ borderBottomColor: Colors[theme].mutedText }}
                      keyboardType="number-pad"
                      maxLength={2}
                    />
                    <ThemedText
                      className="text-base mx-1"
                      lightColor={Colors.light.mutedText}
                      darkColor={Colors.dark.mutedText}
                    >
                      /
                    </ThemedText>
                    <ThemedTextInput
                      ref={yearRef}
                      value={birthYear}
                      onChangeText={(text) => {
                        const numeric = text.replace(/\D/g, "").slice(0, 4);
                        setBirthYear(numeric);
                        setBirthdayError(null);
                      }}
                      placeholder="YYYY"
                      placeholderTextColor={Colors[theme].mutedText}
                      className={`min-w-[52px] ${DATE_PART_CLASS_NAME}`}
                      style={{ borderBottomColor: Colors[theme].mutedText }}
                      keyboardType="number-pad"
                      maxLength={4}
                    />
                  </View>
                  {birthdayMutation.isPending ? (
                    <ActivityIndicator
                      color={Colors[theme].accentBlue}
                      className="ml-2"
                    />
                  ) : (
                    <View className="flex-row -my-[6px] -mr-[12px] ml-2">
                      <IconButton icon="cancel" onPress={handleCancelBirthday} />
                      <IconButton icon="save" onPress={handleSaveBirthday} />
                    </View>
                  )}
                </>
              ) : (
                <>
                  <ThemedText className="flex-1 text-base ml-3">
                    Birthday
                  </ThemedText>
                  <ThemedText
                    className="text-base"
                    lightColor={Colors.light.mutedText}
                    darkColor={Colors.dark.mutedText}
                  >
                    {profile?.birthday
                      ? formatDisplayBirthday(profile.birthday)
                      : "Not set"}
                  </ThemedText>
                  <IconButton
                    icon="edit"
                    accessibilityLabel="Edit birthday"
                    className="-my-[6px] -mr-[13px]"
                    onPress={handleEditBirthday}
                  />
                </>
              )}
            </View>
            {birthdayError && (
              <View className="px-4 pb-3">
                <ThemedText
                  lightColor={Colors.light.danger}
                  darkColor={Colors.dark.danger}
                >
                  {birthdayError}
                </ThemedText>
              </View>
            )}

            <RowDivider />

            {/* Gender row */}
            <TouchableOpacity
              className="flex-row items-center px-4 py-4"
              onPress={() => genderSheetRef.current?.present()}
              activeOpacity={0.7}
            >
              <IconBox name="people" color={Colors[theme].accentTeal} />
              <ThemedText className="flex-1 text-base ml-3">Gender</ThemedText>
              <ThemedText
                className="text-base mr-1"
                lightColor={Colors.light.mutedText}
                darkColor={Colors.dark.mutedText}
              >
                {profile?.gender ? genderLabel(profile.gender) : "Not set"}
              </ThemedText>
              <MaterialIcons
                name="chevron-right"
                size={22}
                color={Colors[theme].mutedText}
              />
            </TouchableOpacity>
          </SectionCard>

          {/* ── Preferences ── */}
          <ThemedText type="label" className="mb-3 ml-2 mt-6">
            Preferences
          </ThemedText>

          <SectionCard>
            {/* Only the tab bar has haptics, and only on iOS. */}
            {Platform.OS === "ios" && (
              <>
                <View className="flex-row items-center px-4 py-4">
                  <IconBox name="vibration" color={Colors[theme].highlight} />
                  <ThemedText className="flex-1 text-base ml-3">Haptics</ThemedText>
                  <ThemedSwitch
                    value={hapticsEnabled}
                    onValueChange={handleHapticsToggle}
                  />
                </View>

                <RowDivider />
              </>
            )}

            <View className="flex-row px-4 py-4">
              <View className="justify-center">
                <IconBox
                  name="fitness-center"
                  color={Colors[theme].accentBlue}
                />
              </View>
              <View className="flex-1 ml-3">
                <ThemedText className="text-base">Fixed Reps</ThemedText>
                <ThemedText
                  lightColor={Colors.light.mutedText}
                  darkColor={Colors.dark.mutedText}
                >
                  {defaultFixedReps
                    ? "Enter exact rep count"
                    : "Pick from rep range"}
                </ThemedText>
              </View>
              <View className="justify-center">
                <ThemedSwitch
                  value={defaultFixedReps}
                  onValueChange={handleDefaultRepTypeToggle}
                />
              </View>
            </View>

            <RowDivider />

            <TouchableOpacity
              className="flex-row px-4 py-4"
              onPress={() =>
                handleDefaultMeasurementChange(
                  defaultMeasurement === "kg" ? "lbs" : "kg",
                )
              }
              activeOpacity={0.7}
            >
              <View className="justify-center">
                <IconBox
                  name="monitor-weight"
                  color={Colors[theme].accentTeal}
                />
              </View>
              <View className="flex-1 ml-3">
                <ThemedText className="text-base">
                  Default Measurement
                </ThemedText>
                <ThemedText
                  lightColor={Colors.light.mutedText}
                  darkColor={Colors.dark.mutedText}
                >
                  Tap to change
                </ThemedText>
              </View>
              <View className="justify-center">
                <MeasurementPill measurement={defaultMeasurement} />
              </View>
            </TouchableOpacity>

            <RowDivider />

            <View className="flex-row px-4 py-4">
              <View className="justify-center">
                <IconBox name="insights" color={Colors[theme].secondary} />
              </View>
              <View className="flex-1 ml-3">
                <ThemedText className="text-base">Share Usage Data</ThemedText>
                <ThemedText
                  lightColor={Colors.light.mutedText}
                  darkColor={Colors.dark.mutedText}
                >
                  Anonymous stats that help improve Hercule. Never your
                  workouts, weights, or messages.
                </ThemedText>
              </View>
              <View className="justify-center">
                <ThemedSwitch
                  value={analyticsEnabled}
                  onValueChange={handleAnalyticsToggle}
                />
              </View>
            </View>
          </SectionCard>

          {/* ── Account ── */}
          <ThemedText type="label" className="mb-3 ml-2 mt-6">
            Account
          </ThemedText>

          <SectionCard>
            <TouchableOpacity
              className="flex-row items-center px-4 py-4"
              onPress={handleSignout}
              activeOpacity={0.7}
            >
              <IconBox name="logout" color={Colors[theme].danger} />
              <ThemedText
                className="flex-1 text-base ml-3"
                lightColor={Colors.light.danger}
                darkColor={Colors.dark.danger}
              >
                Sign Out
              </ThemedText>
            </TouchableOpacity>

            <RowDivider />

            <TouchableOpacity
              className="flex-row items-center px-4 py-4"
              onPress={() => router.push("/deleteAccount")}
              activeOpacity={0.7}
            >
              <IconBox name="delete-forever" color={Colors[theme].danger} />
              <ThemedText
                className="flex-1 text-base ml-3"
                lightColor={Colors.light.danger}
                darkColor={Colors.dark.danger}
              >
                Delete Account
              </ThemedText>
              <MaterialIcons
                name="chevron-right"
                size={22}
                color={Colors[theme].danger}
              />
            </TouchableOpacity>
          </SectionCard>

          {/* ── Developer ── */}
          {__DEV__ && (
            <>
              <ThemedText type="label" className="mb-3 ml-2 mt-6">
                Developer
              </ThemedText>

              <SectionCard>
                <TouchableOpacity
                  className="flex-row items-center px-4 py-4"
                  onPress={() => router.push("/devTools")}
                  activeOpacity={0.7}
                >
                  <IconBox name="build" color={Colors[theme].accentPurple} />
                  <ThemedText className="ml-3 flex-1 text-base">
                    Developer Tools
                  </ThemedText>
                  <MaterialIcons
                    name="chevron-right"
                    size={22}
                    color={Colors[theme].mutedText}
                  />
                </TouchableOpacity>
              </SectionCard>
            </>
          )}
        </ScrollView>
      </SkeletonScope>

      <ThemedBottomSheetModal ref={genderSheetRef}>
        <BottomSheetView>
          <ThemedText type="defaultSemiBold" className="text-center mb-4 mt-2">
            Select Gender
          </ThemedText>
          {GENDER_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.value}
              onPress={() => handleSelectGender(option.value)}
              disabled={genderMutation.isPending}
              className="flex-row items-center justify-between px-6 py-4 border-b"
              style={{ borderBottomColor: Colors[theme].cardBorderColor }}
            >
              <ThemedText className="text-base">{option.label}</ThemedText>
              {genderMutation.isPending && profile?.gender === option.value && (
                <ActivityIndicator color={Colors[theme].accentBlue} />
              )}
            </TouchableOpacity>
          ))}
          <ThemedView style={{ height: insets.bottom + 16 }} />
        </BottomSheetView>
      </ThemedBottomSheetModal>
    </>
  );
}
