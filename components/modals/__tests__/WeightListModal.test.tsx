/** Deleting a weight log from the list asks first. */
import WeightListModal from "@/components/modals/WeightListModal";
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import { Alert } from "react-native";

jest.mock("@/lib/firebase/user", () => ({ getUserSettings: () => Promise.resolve({ measure: "kg" }) }));
jest.mock("@/lib/firebase/weight", () => ({ deleteWeightLogById: jest.fn() }));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({ handleMutationError: jest.fn(), handleQueryError: jest.fn() }),
}));
jest.mock("@expo/vector-icons", () => ({ Feather: () => null, FontAwesome6: () => null }));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

test("asks before deleting a weight log", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  await render(<WeightListModal weightLogs={[{ id: "a", date: "2026-12-01", weight: 80 }]} />, {
    wrapper: queryWrapper(createTestQueryClient()),
  });

  await fireEvent.press(screen.getByRole("button", { name: "Delete" }));

  expect(alert).toHaveBeenCalledWith(
    "Delete weight log",
    "Are you sure you want to delete this weight log?",
    expect.any(Array),
  );
});
