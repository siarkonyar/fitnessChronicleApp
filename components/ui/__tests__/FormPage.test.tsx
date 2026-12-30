/** A form page: its own header, scrolling content, and a fixed button. */
import { Button } from "@/components/Button";
import FormPage, { type FormPageProps } from "@/components/ui/FormPage";
import {
  readableText,
  type RenderedTree,
} from "@/components/ui/__tests__/skeletonTestUtils";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import React from "react";

let mockInsets = { top: 47, bottom: 34, left: 0, right: 0 };
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => mockInsets,
}));
jest.mock("expo-router", () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() },
}));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);
const mockGradient = jest.fn();
jest.mock("expo-linear-gradient", () => ({
  LinearGradient: (props: object) => {
    mockGradient(props);
    return null;
  },
}));

const show = (props: Partial<FormPageProps> = {}) =>
  render(
    <FormPage title="Log exercise" action={<Button>Save it</Button>} {...props}>
      <SkeletonText>The form</SkeletonText>
    </FormPage>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockInsets = { top: 47, bottom: 34, left: 0, right: 0 };
});

test("shows its title, content and button", async () => {
  await show();

  expect(screen.getByRole("header", { name: "Log exercise" })).toBeTruthy();
  expect(screen.getByText("The form")).toBeTruthy();
  expect(screen.getByText("Save it")).toBeTruthy();
});

test("goes back", async () => {
  jest.mocked(router.canGoBack).mockReturnValue(true);
  await show();

  await fireEvent.press(screen.getByRole("button", { name: "Back" }));

  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});

test("goes to Home when there is nothing to go back to", async () => {
  jest.mocked(router.canGoBack).mockReturnValue(false);
  await show();

  await fireEvent.press(screen.getByRole("button", { name: "Back" }));

  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith("/(tabs)");
});

test("can be left while it loads", async () => {
  jest.mocked(router.canGoBack).mockReturnValue(true);
  await show({ isLoading: true });

  expect(readableText(screen.toJSON() as unknown as RenderedTree)).toEqual([]);
  expect(screen.queryByText("Save it")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Back" }));

  expect(router.back).toHaveBeenCalledTimes(1);
});

test("takes a control at the right of the header", async () => {
  await show({ headerRight: <SkeletonText>Delete</SkeletonText> });

  expect(screen.getByText("Delete")).toBeTruthy();
});

test("fades the content into the page colour above the button", async () => {
  await show();

  const page = Colors.light.background;
  expect(mockGradient).toHaveBeenCalledWith(
    expect.objectContaining({ colors: [`${page}00`, page], pointerEvents: "none" }),
  );
});

test("keeps clear of the status bar and the home indicator", async () => {
  await show();

  expect(screen.getByTestId("form-page-scroll").props.contentContainerStyle)
    // The design's 54 and 136 points on a phone with these safe areas.
    .toEqual({ paddingTop: 54, paddingBottom: 136 });
  expect(screen.getByTestId("form-page-action")).toHaveStyle({
    paddingBottom: 34,
  });
});

test("keeps the button off the edge without a home indicator", async () => {
  mockInsets = { top: 20, bottom: 0, left: 0, right: 0 };
  await show();

  expect(screen.getByTestId("form-page-action")).toHaveStyle({
    paddingBottom: 16,
  });
});

test("leaves out the button and its room when there is nothing to save", async () => {
  await show({ action: undefined });

  expect(screen.getByText("The form")).toBeTruthy();
  expect(screen.queryByTestId("form-page-action")).toBeNull();
  expect(
    screen.getByTestId("form-page-scroll").props.contentContainerStyle,
  ).toEqual({ paddingTop: 54, paddingBottom: 52 });
});
