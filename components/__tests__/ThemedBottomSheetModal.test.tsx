/** What every sheet of the app has in common. */
import ThemedBottomSheetModal from "@/components/ThemedBottomSheetModal";
import { render } from "@testing-library/react-native";
import React from "react";
import { Text } from "react-native";

const mockSheet = jest.fn();
jest.mock("@gorhom/bottom-sheet", () => ({
  useBottomSheetModal: () => ({ dismiss: jest.fn() }),
  BottomSheetModal: (props: { children: React.ReactNode }) => {
    mockSheet(props);
    return props.children;
  },
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }),
}));
jest.mock("@/components/ui/BottomSheetBlurBackdrop", () => () => null);

test("stays below the status bar when a keyboard pushes it up", async () => {
  await render(
    <ThemedBottomSheetModal>
      <Text>Labels</Text>
    </ThemedBottomSheetModal>,
  );

  expect(mockSheet).toHaveBeenCalledWith(
    expect.objectContaining({ topInset: 59 }),
  );
});
