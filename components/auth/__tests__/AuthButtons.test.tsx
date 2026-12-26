/** AuthButtons: two matching sign-in buttons, Apple's on iOS only. */
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import { Platform } from "react-native";
import AuthButtons from "../AuthButtons";

const mockGetAppleCredential = jest.fn();
const mockGetGoogleCredential = jest.fn();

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
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));

const originalPlatform = Platform.OS;

beforeEach(() => {
  mockGetAppleCredential.mockResolvedValue({});
  mockGetGoogleCredential.mockResolvedValue({});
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
