/** AuthButtons: two matching sign-in buttons, Apple's on iOS only. */
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import { Platform } from "react-native";
import { logEvent } from "@/lib/analytics/client";
import { SignInCancelledError } from "@/lib/firebase/signInCancellation";
import AuthButtons from "../AuthButtons";

const mockGetAppleCredential = jest.fn();
const mockGetGoogleCredential = jest.fn();
const mockSignInWithTestAccount = jest.fn();
const mockEmulators = { isUsingEmulators: false };

jest.mock("@react-native-firebase/auth", () => ({
  getAuth: jest.fn(),
  signInWithCredential: jest.fn(async () => ({
    additionalUserInfo: { isNewUser: false },
  })),
}));
jest.mock("@/lib/firebase/credentials", () => ({
  getAppleCredential: () => mockGetAppleCredential(),
  getGoogleCredential: () => mockGetGoogleCredential(),
}));
jest.mock("@/lib/firebase/emulators", () => ({
  get isUsingEmulators() {
    return mockEmulators.isUsingEmulators;
  },
}));
jest.mock("@/lib/firebase/testSignIn", () => ({
  signInWithTestAccount: () => mockSignInWithTestAccount(),
}));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));

const originalPlatform = Platform.OS;

beforeEach(() => {
  mockGetAppleCredential.mockResolvedValue({});
  mockGetGoogleCredential.mockResolvedValue({});
  mockSignInWithTestAccount.mockResolvedValue({});
  mockEmulators.isUsingEmulators = false;
});

afterEach(() => {
  Platform.OS = originalPlatform;
  jest.clearAllMocks();
});

test("gives both buttons the same shape on iOS", async () => {
  Platform.OS = "ios";
  await render(<AuthButtons />);

  const apple = screen.getByRole("button", { name: "Sign in with Apple" });
  const google = screen.getByRole("button", { name: "Sign in with Google" });

  expect(apple.props.className).toBe(google.props.className);
  expect(apple.props.style).toEqual(google.props.style);
});

test("offers only Google on Android", async () => {
  Platform.OS = "android";
  await render(<AuthButtons />);

  expect(screen.queryByText("Sign in with Apple")).toBeNull();
  expect(screen.getByText("Sign in with Google")).toBeTruthy();
});

test("each button starts its own provider's sign-in", async () => {
  Platform.OS = "ios";
  await render(<AuthButtons />);

  await fireEvent.press(screen.getByText("Sign in with Apple"));
  expect(mockGetAppleCredential).toHaveBeenCalledTimes(1);
  expect(mockGetGoogleCredential).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByText("Sign in with Google"));
  expect(mockGetGoogleCredential).toHaveBeenCalledTimes(1);
});

test("does nothing when disabled", async () => {
  Platform.OS = "ios";
  await render(<AuthButtons disabled />);

  await fireEvent.press(screen.getByText("Sign in with Apple"));
  await fireEvent.press(screen.getByText("Sign in with Google"));

  expect(mockGetAppleCredential).not.toHaveBeenCalled();
  expect(mockGetGoogleCredential).not.toHaveBeenCalled();
});

test("hides the test sign-in outside the emulators", async () => {
  await render(<AuthButtons />);

  expect(screen.queryByText("Test sign-in")).toBeNull();
});

test("offers the test sign-in with the emulators, and reports no event", async () => {
  mockEmulators.isUsingEmulators = true;
  await render(<AuthButtons />);

  await fireEvent.press(screen.getByText("Test sign-in"));

  expect(mockSignInWithTestAccount).toHaveBeenCalledTimes(1);
  expect(mockGetGoogleCredential).not.toHaveBeenCalled();
  expect(logEvent).not.toHaveBeenCalled();
});

test("enables the buttons again when the test sign-in fails", async () => {
  const consoleError = jest.spyOn(console, "error").mockImplementation();
  mockEmulators.isUsingEmulators = true;
  mockSignInWithTestAccount.mockRejectedValueOnce(new Error("offline"));
  await render(<AuthButtons />);

  await fireEvent.press(screen.getByText("Test sign-in"));
  await fireEvent.press(screen.getByText("Test sign-in"));

  expect(consoleError).toHaveBeenCalledWith(
    "Test Sign-In Error:",
    expect.any(Error),
  );
  expect(mockSignInWithTestAccount).toHaveBeenCalledTimes(2);
  consoleError.mockRestore();
});

test("the test sign-in does nothing when disabled", async () => {
  mockEmulators.isUsingEmulators = true;
  await render(<AuthButtons disabled />);

  await fireEvent.press(screen.getByText("Test sign-in"));

  expect(mockSignInWithTestAccount).not.toHaveBeenCalled();
});

test("a closed Google prompt is no error, and the buttons work again", async () => {
  const consoleError = jest.spyOn(console, "error").mockImplementation();
  mockGetGoogleCredential.mockRejectedValueOnce(new SignInCancelledError());
  await render(<AuthButtons />);

  await fireEvent.press(screen.getByText("Sign in with Google"));
  await fireEvent.press(screen.getByText("Sign in with Google"));

  expect(consoleError).not.toHaveBeenCalled();
  expect(mockGetGoogleCredential).toHaveBeenCalledTimes(2);
  consoleError.mockRestore();
});
