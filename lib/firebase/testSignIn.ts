import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
} from "@react-native-firebase/auth";
import type { UserCredential } from "./authTypes";
import { isUsingEmulators } from "./emulators";

/** Always the same account, so its data is there again on the next sign-in. */
const TEST_ACCOUNT = {
  sub: "hercule-test-account",
  email: "tester@example.test",
  email_verified: true,
  name: "Test Account",
} as const;

/**
 * DEV ONLY: sign in without Google's own screen. The Auth emulator accepts a
 * Google ID token written as plain JSON, so this needs no real account and no
 * registered signing key. The live project rejects such a token; the check
 * keeps the request from ever being sent there.
 */
export const signInWithTestAccount = async (): Promise<UserCredential> => {
  if (!isUsingEmulators) {
    throw new Error("Test sign-in needs the Firebase emulators");
  }

  return signInWithCredential(
    getAuth(),
    GoogleAuthProvider.credential(JSON.stringify(TEST_ACCOUNT)),
  );
};
