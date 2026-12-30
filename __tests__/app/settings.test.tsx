/** Settings profile rows: each edit starts from the stored profile. */
import { saveHapticsEnabled } from "@/lib/offlineStorage";
import { reloadAsync } from "expo-updates";
import { Platform } from "react-native";
import Settings from "@/app/(screens)/settings";
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React from "react";

const mockGetUserProfile = jest.fn();
const mockUpdateUserProfile = jest.fn();
const mockRefreshUser = jest.fn();

const mockSignOut = jest.fn();
const mockHandleMutationError = jest.fn();
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({ handleMutationError: mockHandleMutationError }),
}));
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ refreshUser: mockRefreshUser, signOut: () => mockSignOut() }),
}));
jest.mock("@/lib/firebase/user", () => ({
  getUserProfile: () => mockGetUserProfile(),
  getUserSettings: () => Promise.resolve({}),
  updateUserProfile: (update: unknown) => mockUpdateUserProfile(update),
}));
jest.mock("@/lib/offlineStorage", () => ({
  getHapticsEnabled: () => Promise.resolve(true),
  getDefaultRepType: () => Promise.resolve(false),
  getDefaultMeasurement: () => Promise.resolve("kg"),
  saveHapticsEnabled: jest.fn(),
  saveDefaultRepType: jest.fn(),
  saveDefaultMeasurement: jest.fn(),
}));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));
jest.mock("@/lib/analytics/consent", () => ({ setAnalyticsConsent: jest.fn() }));

// Stand-ins for children this suite does not exercise; the real ones need the
// native animation runtime, icon fonts, or a subscription backend.
jest.mock("@/components/cards/PlanUsageCard", () => () => null);
jest.mock("@/components/ThemedBottomSheetModal", () =>
  jest.requireActual("react").forwardRef(() => null),
);
jest.mock("@gorhom/bottom-sheet", () => ({
  BottomSheetView: ({ children }: { children: React.ReactNode }) => children,
}));
// Icon fonts load asynchronously, which only adds act() noise.
jest.mock("@expo/vector-icons", () => ({ Feather: () => null, FontAwesome6: () => null }));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);
const mockStoredKeys = ["hapticsEnabled", "HERCULE_PENDING_EXERCISES:uid"];
const mockRemove = jest.fn();
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getAllKeys: async () => mockStoredKeys,
    multiRemove: (keys: string[]) => mockRemove(keys),
  },
}));
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));
const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  router: { push: (href: string) => mockPush(href), replace: jest.fn() },
}));
jest.mock("expo-updates", () => ({ reloadAsync: jest.fn() }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const storedProfile = { name: "Siar", birthday: "1995-04-12" };

const button = (name: string) => screen.getByRole("button", { name });

async function renderSettings() {
  await render(<Settings />, { wrapper: queryWrapper(createTestQueryClient()) });
  await screen.findByText("Siar");
}

beforeEach(() => {
  mockGetUserProfile.mockResolvedValue(storedProfile);
  mockUpdateUserProfile.mockResolvedValue(undefined);
  mockRefreshUser.mockResolvedValue(undefined);
});

const globalWithDev = global as typeof global & { __DEV__: boolean };

afterEach(() => {
  globalWithDev.__DEV__ = true;
  jest.clearAllMocks();
});

test("opens the name editor on the stored name", async () => {
  await renderSettings();

  await fireEvent.press(button("Edit name"));

  expect(screen.getByDisplayValue("Siar")).toBeTruthy();
});

test("starts again from the stored name after a cancelled edit", async () => {
  await renderSettings();

  await fireEvent.press(button("Edit name"));
  await fireEvent.changeText(screen.getByDisplayValue("Siar"), "Ada");
  await fireEvent.press(button("Cancel"));
  await fireEvent.press(button("Edit name"));

  expect(screen.getByDisplayValue("Siar")).toBeTruthy();
});

test("keeps the editor open until the profile has the new name", async () => {
  await renderSettings();
  let finishReload: (profile: typeof storedProfile) => void = () => undefined;
  mockGetUserProfile.mockImplementation(
    () => new Promise((resolve) => (finishReload = resolve)),
  );

  await fireEvent.press(button("Edit name"));
  await fireEvent.changeText(screen.getByDisplayValue("Siar"), "Ada");
  await act(async () => {
    await fireEvent.press(button("Save"));
  });

  // Still editing while the profile reloads, so the old name never shows.
  expect(screen.getByDisplayValue("Ada")).toBeTruthy();
  expect(screen.queryByText("Siar")).toBeNull();

  await act(async () => finishReload({ ...storedProfile, name: "Ada" }));

  expect(await screen.findByText("Ada")).toBeTruthy();
  expect(mockUpdateUserProfile).toHaveBeenCalledWith({ name: "Ada" });
});

test("opens the birthday editor on the stored birthday", async () => {
  await renderSettings();

  await fireEvent.press(button("Edit birthday"));

  expect(screen.getByDisplayValue("12")).toBeTruthy();
  expect(screen.getByDisplayValue("04")).toBeTruthy();
  expect(screen.getByDisplayValue("1995")).toBeTruthy();
});

test("opens Developer Tools in a development build", async () => {
  await renderSettings();

  await fireEvent.press(screen.getByText("Developer Tools"));

  expect(mockPush).toHaveBeenCalledWith("/devTools");
});

test("hides Developer Tools in a release build", async () => {
  globalWithDev.__DEV__ = false;

  await renderSettings();

  expect(screen.queryByText("Developer Tools")).toBeNull();
});

test("keeps exercises that are not saved online yet when signing out", async () => {
  mockSignOut.mockResolvedValue(undefined);
  await renderSettings();

  await fireEvent.press(screen.getByText("Sign Out"));

  await waitFor(() =>
    expect(mockRemove).toHaveBeenCalledWith(["hapticsEnabled"]),
  );
});

describe("Haptics", () => {
  test("is saved without reloading the app", async () => {
    await renderSettings();
    const [haptics] = screen.getAllByRole("switch");

    await fireEvent(haptics, "valueChange", false);

    expect(saveHapticsEnabled).toHaveBeenCalledWith(false);
    expect(reloadAsync).not.toHaveBeenCalled();
  });

  test("is not offered on Android, which has none", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    await renderSettings();

    expect(screen.queryByText("Haptics")).toBeNull();
    expect(screen.getByText("Fixed Reps")).toBeTruthy();
    jest.restoreAllMocks();
  });
});
