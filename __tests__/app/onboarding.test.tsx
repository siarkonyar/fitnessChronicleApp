/** Onboarding: saves for a real user, and writes nothing in a dev preview. */
import Onboarding from "@/app/(screens)/onboarding";
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React from "react";

const mockParams = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockUpdateUserProfile = jest.fn();
const mockUpdateUserSettings = jest.fn();
const mockSaveDefaultMeasurement = jest.fn();
const mockSetCollectionEnabled = jest.fn();
const mockFlushPendingSignUp = jest.fn();
const mockAskForConsent = jest.fn();

jest.mock("expo-router", () => ({
  router: { back: () => mockBack(), replace: (href: string) => mockReplace(href) },
  useLocalSearchParams: () => mockParams(),
}));
const mockHandleMutationError = jest.fn();
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({ handleMutationError: mockHandleMutationError }),
}));
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ refreshUser: () => Promise.resolve() }),
}));
jest.mock("@/lib/firebase/user", () => ({
  updateUserProfile: (update: unknown) => mockUpdateUserProfile(update),
  updateUserSettings: (update: unknown) => mockUpdateUserSettings(update),
}));
jest.mock("@/lib/offlineStorage", () => ({
  saveDefaultMeasurement: (measure: string) => mockSaveDefaultMeasurement(measure),
}));
jest.mock("@/lib/analytics/client", () => ({
  setCollectionEnabled: (enabled: boolean) => mockSetCollectionEnabled(enabled),
}));
jest.mock("@/lib/analytics/pendingSignUp", () => ({
  flushPendingSignUp: () => mockFlushPendingSignUp(),
}));
jest.mock("@/lib/analytics/consentPrompt", () => ({
  askForAnalyticsConsent: () => mockAskForConsent(),
}));
jest.mock("@expo/vector-icons", () => ({ Feather: () => null }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
// The entrance animation needs the native runtime.
jest.mock("react-native-reanimated", () => {
  const { View: MockView } = jest.requireActual("react-native");
  const animation = { delay: () => animation, duration: () => animation, easing: () => animation };
  return {
    __esModule: true,
    default: { View: ({ children }: { children: React.ReactNode }) => <MockView>{children}</MockView> },
    Easing: { out: () => undefined, quad: undefined },
    FadeInDown: animation,
  };
});

const globalWithDev = global as typeof global & { __DEV__: boolean };

async function fillAndSubmit() {
  await render(<Onboarding />, { wrapper: queryWrapper(createTestQueryClient()) });
  await fireEvent.changeText(screen.getByPlaceholderText("Your name"), "Ada");
  await fireEvent.changeText(screen.getByPlaceholderText("DD"), "12");
  await fireEvent.changeText(screen.getByPlaceholderText("MM"), "04");
  await fireEvent.changeText(screen.getByPlaceholderText("YYYY"), "1995");
  await fireEvent.press(screen.getByText("Female"));
  await act(async () => {
    await fireEvent.press(screen.getByText("Get started"));
  });
}

beforeEach(() => {
  mockParams.mockReturnValue({});
  mockAskForConsent.mockResolvedValue(true);
  mockUpdateUserProfile.mockResolvedValue(undefined);
  mockUpdateUserSettings.mockResolvedValue(undefined);
  mockSaveDefaultMeasurement.mockResolvedValue(undefined);
});

afterEach(() => {
  globalWithDev.__DEV__ = true;
  jest.clearAllMocks();
});

test("saves the profile and enters the app", async () => {
  await fillAndSubmit();

  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/(tabs)"));
  expect(mockUpdateUserProfile).toHaveBeenCalledWith(
    expect.objectContaining({ name: "Ada", birthday: "1995-04-12" }),
  );
  expect(mockSetCollectionEnabled).toHaveBeenCalledWith(true);
});

test("a preview asks for consent, saves nothing, and goes back", async () => {
  mockParams.mockReturnValue({ preview: "true" });

  await fillAndSubmit();

  expect(mockAskForConsent).toHaveBeenCalledTimes(1);
  expect(mockBack).toHaveBeenCalledTimes(1);
  expect(mockUpdateUserProfile).not.toHaveBeenCalled();
  expect(mockUpdateUserSettings).not.toHaveBeenCalled();
  expect(mockSaveDefaultMeasurement).not.toHaveBeenCalled();
  expect(mockSetCollectionEnabled).not.toHaveBeenCalled();
  expect(mockFlushPendingSignUp).not.toHaveBeenCalled();
});

test("only a preview can be closed", async () => {
  const { unmount } = await render(<Onboarding />, {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  expect(screen.queryByLabelText("Close preview")).toBeNull();
  await unmount();

  mockParams.mockReturnValue({ preview: "true" });
  await render(<Onboarding />, { wrapper: queryWrapper(createTestQueryClient()) });
  await fireEvent.press(screen.getByLabelText("Close preview"));

  expect(mockBack).toHaveBeenCalledTimes(1);
});

test("a release build ignores the preview parameter", async () => {
  globalWithDev.__DEV__ = false;
  mockParams.mockReturnValue({ preview: "true" });

  await fillAndSubmit();

  await waitFor(() => expect(mockUpdateUserProfile).toHaveBeenCalled());
  expect(mockBack).not.toHaveBeenCalled();
});
