import { getUserProfile } from "@/lib/firebase/user";
import { isProfileComplete } from "@/lib/profile";

/** Longest a launch waits for the profile before opening the app without it. */
export const PROFILE_WAIT_MS = 3000;

/**
 * The first screen for a signed-in user. Never rejects.
 *
 * Checked on every launch rather than only at sign-up, so force-quitting
 * part-way through onboarding brings the user back to it instead of dropping
 * them into the app with a half-filled profile.
 */
export async function getSignedInRoute() {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new Error("The profile took too long")),
      PROFILE_WAIT_MS,
    );
  });

  try {
    const profile = await Promise.race([getUserProfile(), timeout]);
    return isProfileComplete(profile)
      ? ("/(tabs)" as const)
      : ("/(screens)/onboarding" as const);
  } catch (error) {
    // A failed or slow read (usually offline) must not strand the user on the
    // splash or trap them in onboarding they cannot submit. Let them in; the
    // next launch will ask again.
    console.warn("Could not read profile for onboarding check:", error);
    return "/(tabs)" as const;
  } finally {
    clearTimeout(timeoutId);
  }
}
