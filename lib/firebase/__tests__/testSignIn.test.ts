/** Test sign-in: a made-up Google account that only the Auth emulator accepts. */
import { signInWithTestAccount } from "../testSignIn";

const mockEmulators = { isUsingEmulators: true };
const mockSignInWithCredential = jest.fn();

jest.mock("../emulators", () => ({
  get isUsingEmulators() {
    return mockEmulators.isUsingEmulators;
  },
}));
jest.mock("@react-native-firebase/auth", () => ({
  getAuth: () => "auth",
  GoogleAuthProvider: {
    credential: (idToken: string) => ({ providerId: "google.com", idToken }),
  },
  signInWithCredential: (...args: unknown[]) =>
    mockSignInWithCredential(...args),
}));

beforeEach(() => {
  mockEmulators.isUsingEmulators = true;
  mockSignInWithCredential.mockReset().mockResolvedValue({});
});

test("signs in with an unsigned Google token for a made-up account", async () => {
  await signInWithTestAccount();

  const [auth, credential] = mockSignInWithCredential.mock.calls[0];
  expect(auth).toBe("auth");
  expect(credential.providerId).toBe("google.com");
  expect(JSON.parse(credential.idToken)).toEqual({
    sub: "hercule-test-account",
    email: "tester@example.test",
    email_verified: true,
    name: "Test Account",
  });
});

test("refuses to run against the live project", async () => {
  mockEmulators.isUsingEmulators = false;

  await expect(signInWithTestAccount()).rejects.toThrow(
    "Test sign-in needs the Firebase emulators",
  );
  expect(mockSignInWithCredential).not.toHaveBeenCalled();
});
