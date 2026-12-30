/** The label of a program day, chosen in the shared label sheet. */
import AddProgramDayCard from "@/components/cards/AddProgramDayCard";
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: () =>
    Promise.resolve([{ id: "pull", label: "🎣", description: "Pull" }]),
}));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleMutationError: jest.fn(),
    handleQueryError: jest.fn(),
  }),
}));
jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("@/components/ThemedBottomSheetModal", () =>
  jest.requireActual("@/components/ui/__tests__/sheetMock"),
);
jest.mock("@gorhom/bottom-sheet", () => {
  const { TextInput, View } = jest.requireActual("react-native");
  return {
    BottomSheetTextInput: TextInput,
    BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
    BottomSheetScrollView: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }),
}));
jest.mock("@/components/modals/AddProgramExerciseModal", () => () => null);
jest.mock("@expo/vector-icons", () => {
  const { Text } = jest.requireActual("react-native");
  return {
    Feather: ({ name }: { name: string }) => <Text>{`icon:${name}`}</Text>,
    FontAwesome6: () => null,
  };
});
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

test("hands over the chosen label without its id, and closes", async () => {
  const onSelectLabel = jest.fn();
  await render(
    <AddProgramDayCard
      index={1}
      day={{ isRestDay: false, exercises: [] }}
      onSelectLabel={onSelectLabel}
      onAddExercise={jest.fn()}
      onEditExercise={jest.fn()}
      onDeleteExercise={jest.fn()}
      onDeleteDay={jest.fn()}
    />,
    { wrapper: queryWrapper(createTestQueryClient()) },
  );

  await fireEvent.press(screen.getAllByText("icon:plus")[0]);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(screen.getByText("Choose label")).toBeTruthy();
  expect(screen.getByText("DAY")).toBeTruthy();
  expect(screen.getByText("2")).toBeTruthy();

  await fireEvent.press(screen.getByRole("button", { name: "Pull" }));

  expect(onSelectLabel).toHaveBeenCalledWith({ label: "🎣", description: "Pull" });
  expect(screen.queryByText("Choose label")).toBeNull();
});
