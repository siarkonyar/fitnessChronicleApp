/** Android's Back button closes a sheet, not the page behind it. */
import ThemedBottomSheetModal from "@/components/ThemedBottomSheetModal";
import { render } from "@testing-library/react-native";
import React from "react";
import { BackHandler, Text } from "react-native";

const mockDismiss = jest.fn();
jest.mock("@gorhom/bottom-sheet", () => ({
  useBottomSheetModal: () => ({ dismiss: mockDismiss }),
  BottomSheetModal: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }),
}));
jest.mock("@/components/ui/BottomSheetBlurBackdrop", () => () => null);

let listeners: (() => boolean | null | undefined)[];

/** As Android does: the newest listener first, until one takes it. */
const pressBack = () => [...listeners].reverse().some((listener) => listener());

beforeEach(() => {
  listeners = [];
  mockDismiss.mockClear();
  jest.spyOn(BackHandler, "addEventListener").mockImplementation((_, listener) => {
    listeners.push(listener as () => boolean);
    return {
      remove: () => {
        listeners = listeners.filter((other) => other !== listener);
      },
    } as ReturnType<typeof BackHandler.addEventListener>;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

const sheet = (
  <ThemedBottomSheetModal>
    <Text>Labels</Text>
  </ThemedBottomSheetModal>
);

test("closes only the top sheet, and leaves the page as it was", async () => {
  const onPageBack = jest.fn(() => true);
  BackHandler.addEventListener("hardwareBackPress", onPageBack);
  await render(sheet);
  await render(sheet);

  expect(pressBack()).toBe(true);

  // Without a key, this closes the sheet that was opened last.
  expect(mockDismiss.mock.calls).toEqual([[]]);
  expect(onPageBack).not.toHaveBeenCalled();
});

test("leaves the button to the page once the sheet is closed", async () => {
  const onPageBack = jest.fn(() => true);
  BackHandler.addEventListener("hardwareBackPress", onPageBack);
  const { unmount } = await render(sheet);
  await unmount();

  pressBack();

  expect(mockDismiss).not.toHaveBeenCalled();
  expect(onPageBack).toHaveBeenCalledTimes(1);
});
