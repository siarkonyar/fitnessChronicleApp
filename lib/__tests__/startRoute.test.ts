/** Where a signed-in user lands, without ever waiting on a slow network. */
import { getUserProfile } from "@/lib/firebase/user";
import { PROFILE_WAIT_MS, getSignedInRoute } from "@/lib/startRoute";

jest.mock("@/lib/firebase/user", () => ({ getUserProfile: jest.fn() }));
jest.mock("@/lib/profile", () => ({
  isProfileComplete: (profile: { name?: string }) => !!profile.name,
}));

const mockGetUserProfile = jest.mocked(getUserProfile);

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("opens the app when the profile is complete", async () => {
  mockGetUserProfile.mockResolvedValue({ name: "Ada" });

  await expect(getSignedInRoute()).resolves.toBe("/(tabs)");
  expect(jest.getTimerCount()).toBe(0);
});

test("returns to onboarding when the profile is incomplete", async () => {
  mockGetUserProfile.mockResolvedValue({});

  await expect(getSignedInRoute()).resolves.toBe("/(screens)/onboarding");
});

test("opens the app when the profile cannot be read", async () => {
  mockGetUserProfile.mockRejectedValue(new Error("unavailable"));

  await expect(getSignedInRoute()).resolves.toBe("/(tabs)");
});

test("opens the app when the profile takes too long", async () => {
  mockGetUserProfile.mockReturnValue(new Promise(() => undefined));

  const route = getSignedInRoute();
  await jest.advanceTimersByTimeAsync(PROFILE_WAIT_MS);

  await expect(route).resolves.toBe("/(tabs)");
});
