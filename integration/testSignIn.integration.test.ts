/** The test sign-in against the real Auth emulator, which must accept its token. */
import { signInWithTestAccount } from "@/lib/firebase/testSignIn";
import { signOutUser } from "./support/emulator";

// The suite runs with __DEV__ off, where the app itself never uses emulators.
jest.mock("@/lib/firebase/emulators", () => ({ isUsingEmulators: true }));

afterAll(async () => {
  await signOutUser();
});

test("creates the test account once, then returns to the same one", async () => {
  const first = await signInWithTestAccount();
  await signOutUser();
  const second = await signInWithTestAccount();

  expect(first.additionalUserInfo?.isNewUser).toBe(true);
  expect(first.user.email).toBe("tester@example.test");
  expect(second.additionalUserInfo?.isNewUser).toBe(false);
  expect(second.user.uid).toBe(first.user.uid);
});
