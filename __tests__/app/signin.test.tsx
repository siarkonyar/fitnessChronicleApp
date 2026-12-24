/** Sign-in: the native splash covers it until its background is on screen. */
import SignIn from "@/app/signin";
import { hideSplash } from "@/lib/splashScreen";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

jest.mock("@/lib/splashScreen", () => ({ hideSplash: jest.fn() }));
jest.mock("@/hooks/useIsDevPreview", () => ({ useIsDevPreview: () => false }));
jest.mock("@/components/auth/AuthPage", () => () => null);
jest.mock("@/components/dev/ClosePreviewButton", () => ({
  ClosePreviewButton: () => null,
}));

test("hides the splash when the background has loaded or failed", async () => {
  await render(<SignIn />);
  expect(hideSplash).not.toHaveBeenCalled();

  await fireEvent(screen.getByTestId("signin-background"), "loadEnd");
  expect(hideSplash).toHaveBeenCalledTimes(1);
});
