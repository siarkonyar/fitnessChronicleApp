import { Colors } from "@/constants/Colors";
import { logEvent } from "@/lib/analytics/client";
import { rememberSignUp } from "@/lib/analytics/pendingSignUp";
import {
  getAppleCredential,
  getGoogleCredential,
} from "@/lib/firebase/credentials";
import { isUsingEmulators } from "@/lib/firebase/emulators";
import { isSignInCancellation } from "@/lib/firebase/signInCancellation";
import { signInWithTestAccount } from "@/lib/firebase/testSignIn";
import {
  getAuth,
  signInWithCredential,
} from "@react-native-firebase/auth";
import type { UserCredential } from "@/lib/firebase/authTypes";
import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { SvgXml } from "react-native-svg";

const ICON_SIZE = 22;

// Google's own "G" artwork. Its colours are fixed by Google's brand rules.
const GOOGLE_LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
</svg>`;

type AuthButtonsProps = {
  disabled?: boolean;
};

export default function AuthButtons({ disabled = false }: AuthButtonsProps) {
  const [loading, setLoading] = useState(false);
  const isDisabled = disabled || loading;

  async function onGoogleButtonPress() {
    try {
      setLoading(true);

      const googleCredential = await getGoogleCredential();

      // Sign-in the user with the credential
      const userCredential = await signInWithCredential(
        getAuth(),
        googleCredential,
      );

      reportSignIn(userCredential, "google");

      return userCredential;
    } catch (error) {
      // Closing the prompt is a choice, not a failure.
      if (isSignInCancellation(error)) return;
      console.error("Google Sign-In Error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }

  /**
   * Reports a completed sign-in as either a first one or a return.
   *
   * Firebase answers this for us: isNewUser is true only on the credential
   * that created the account. Without it every sign-in looks identical and
   * there is no way to tell growth from habit — which is the one thing these
   * two events exist to separate.
   *
   * login and sign_up are GA4's own recommended names, so they feed the
   * built-in acquisition reports instead of sitting as custom events.
   */
  function reportSignIn(
    credential: UserCredential,
    method: "google" | "apple",
  ) {
    if (credential.additionalUserInfo?.isNewUser) {
      // Held rather than sent. Analytics are off until onboarding asks for
      // consent, which happens after this — sending it here would mean the SDK
      // dropped every sign_up the app ever produced. Onboarding spends it once
      // the answer is recorded. See lib/analytics/pendingSignUp.ts.
      rememberSignUp(method);
      return;
    }

    logEvent("login", { method });
  }

  async function onAppleButtonPress() {
    try {
      setLoading(true);

      const appleCredential = await getAppleCredential();

      // Sign the user in with the credential
      const userCredential = await signInWithCredential(
        getAuth(),
        appleCredential,
      );

      reportSignIn(userCredential, "apple");

      return userCredential;
    } catch (error) {
      if (isSignInCancellation(error)) return;
      console.error("Apple Sign-In Error:", error);
      console.error("Error Code:", (error as any).code);
      console.error("Error Message:", (error as any).message);
      throw error;
    } finally {
      setLoading(false);
    }
  }

  // Reports no analytics event: the account is made up, and analytics has no
  // emulator to send it to.
  async function onTestButtonPress() {
    try {
      setLoading(true);
      await signInWithTestAccount();
    } catch (error) {
      console.error("Test Sign-In Error:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="w-full gap-3">
      {Platform.OS === "ios" && (
        <ProviderButton
          label="Sign in with Apple"
          icon={
            <Ionicons
              name="logo-apple"
              size={ICON_SIZE}
              color={Colors.light.text}
            />
          }
          disabled={isDisabled}
          onPress={onAppleButtonPress}
        />
      )}
      <ProviderButton
        label="Sign in with Google"
        icon={<SvgXml width={ICON_SIZE} height={ICON_SIZE} xml={GOOGLE_LOGO} />}
        disabled={isDisabled}
        onPress={onGoogleButtonPress}
      />
      {isUsingEmulators && (
        <ProviderButton
          label="Test sign-in"
          icon={
            <Ionicons
              name="flask"
              size={ICON_SIZE}
              color={Colors.light.text}
            />
          }
          disabled={isDisabled}
          onPress={onTestButtonPress}
        />
      )}
    </View>
  );
}

type ProviderButtonProps = {
  label: string;
  icon: ReactNode;
  disabled: boolean;
  onPress: () => void;
};

/**
 * One sign-in button. Every provider gets the same size and white fill, which
 * both Apple and Google allow for their logos. The icon column has a matching
 * empty one on the right, so icons line up and labels stay centred.
 */
function ProviderButton({
  label,
  icon,
  disabled,
  onPress,
}: ProviderButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-[52px] w-full flex-row items-center rounded-xl px-4 py-3 active:opacity-80 ${
        disabled ? "opacity-60" : ""
      }`}
      style={{ backgroundColor: Colors.light.cardBackground }}
    >
      <View className="w-7 items-center">{icon}</View>
      <Text
        className="flex-1 text-center text-base font-semibold"
        style={{ color: Colors.light.text }}
      >
        {label}
      </Text>
      <View className="w-7" />
    </Pressable>
  );
}
