/** AuthPage: routes a signed-in user onwards, except in a dev preview. */
import { act, render, screen } from "@testing-library/react-native";
import React from "react";
import { Colors } from "@/constants/Colors";
import AuthPage from "../AuthPage";

const mockReplace = jest.fn();
const mockGetUserProfile = jest.fn();
// One object, as Firebase returns: a new one per call would re-run the effect
// that subscribes, forever.
const mockUser = { uid: "user-1" };

jest.mock("expo-router", () => ({
  router: { replace: (href: string) => mockReplace(href) },
  Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@react-native-firebase/auth", () => ({
  getAuth: jest.fn(),
  onAuthStateChanged: (_auth: unknown, listener: (user: unknown) => void) => {
    listener(mockUser);
    return jest.fn();
  },
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@/hooks/useColorScheme", () => ({
  useColorScheme: () => "light",
}));
jest.mock("@/lib/firebase/user", () => ({
  getUserProfile: () => mockGetUserProfile(),
}));
jest.mock("../../LogoIcon", () => () => null);
jest.mock("../AuthButtons", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  return function MockAuthButtons({ disabled }: { disabled?: boolean }) {
    return <MockText>{`buttons disabled:${Boolean(disabled)}`}</MockText>;
  };
});

beforeEach(() => {
  mockGetUserProfile.mockResolvedValue({});
});

afterEach(() => {
  jest.clearAllMocks();
});

test("sends a signed-in user with no profile to onboarding", async () => {
  await render(<AuthPage />);
  await act(async () => undefined);

  expect(mockReplace).toHaveBeenCalledWith("/(screens)/onboarding");
  expect(screen.getByText("buttons disabled:false")).toBeTruthy();
});

test("a preview stays open with the sign-in buttons disabled", async () => {
  await render(<AuthPage isPreview />);
  await act(async () => undefined);

  expect(mockReplace).not.toHaveBeenCalled();
  expect(screen.getByText("buttons disabled:true")).toBeTruthy();
});

test("shows no feature labels that could be mistaken for buttons", async () => {
  await render(<AuthPage isPreview />);
  await act(async () => undefined);

  expect(screen.getByText(/Log workouts, assign labels/)).toBeTruthy();
  expect(screen.queryByText("Workout logging")).toBeNull();
  expect(screen.queryByText("Daily labels")).toBeNull();
});

test("keeps its text light on the dark photo, even in light mode", async () => {
  await render(<AuthPage isPreview />);
  await act(async () => undefined);

  expect(screen.getByText("Train with intent.")).toHaveStyle({
    color: Colors.dark.text,
  });
});
