/** Delete account: a closed sign-in prompt is not reported as a failure. */
import DeleteAccount from "@/app/(screens)/deleteAccount";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { SignInCancelledError } from "@/lib/firebase/signInCancellation";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import { Alert } from "react-native";

const mockDeleteAccount = jest.fn();
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { providerData: [{ providerId: "google.com" }] },
    deleteAccount: () => mockDeleteAccount(),
  }),
}));
jest.mock("@/lib/firebase/credentials", () => ({
  APPLE_PROVIDER_ID: "apple.com",
  GOOGLE_PROVIDER_ID: "google.com",
}));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));
jest.mock("@/lib/pendingExercises", () => ({
  clearStorageOfDeletedAccount: jest.fn(),
}));
jest.mock("expo-router", () => ({ router: { back: jest.fn() } }));
jest.mock("expo-updates", () => ({ reloadAsync: jest.fn() }));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

const alert = jest.spyOn(Alert, "alert");
const logError = jest.spyOn(console, "error");

/** Confirms the deletion and returns the alert that follows it. */
async function confirmDeletion() {
  await render(<DeleteAccount />, {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  await fireEvent.press(screen.getByText("Delete My Account"));
  const buttons = alert.mock.calls[0][2];
  await act(async () => buttons?.find(({ text }) => text === "Delete")?.onPress?.());
  return alert.mock.lastCall;
}

beforeEach(() => {
  alert.mockReset().mockImplementation(() => undefined);
  logError.mockReset().mockImplementation(() => undefined);
});

afterAll(() => {
  jest.restoreAllMocks();
});

test.each([
  ["Google", new SignInCancelledError()],
  ["Apple", Object.assign(new Error("Cancelled"), { code: "1001" })],
])("says that the deletion was cancelled at %s", async (_provider, error) => {
  mockDeleteAccount.mockRejectedValue(error);

  const [title, message] = (await confirmDeletion()) ?? [];

  expect(title).toBe("Deletion Cancelled");
  expect(message).toContain("Your account was not deleted.");
  expect(logError).not.toHaveBeenCalled();
  expect(screen.getByText("Delete My Account")).toBeTruthy();
});

test("still reports a real failure", async () => {
  mockDeleteAccount.mockRejectedValue(new Error("No ID token found"));

  const [title, message] = (await confirmDeletion()) ?? [];

  expect(title).toBe("Error");
  expect(message).toContain("Failed to delete account.");
});
