/** The program the coach suggests. */
import ProgramProposalCard from "@/components/ai/ProgramProposalCard";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("@/components/modals/ProgramDetailsModal", () => () => null);

const program = {
  name: "Upper Lower",
  days: [
    { isRestDay: false, label: { label: "U", description: "Upper" } },
    { isRestDay: true },
  ],
};
const card = (isAccepted: boolean) => (
  <ProgramProposalCard
    program={program}
    onAccept={onAccept}
    onRegenerate={onRegenerate}
    isDisabled={isAccepted}
    isAccepted={isAccepted}
  />
);
const onAccept = jest.fn();
const onRegenerate = jest.fn();

test("shows the days of the program with both answers", async () => {
  await render(card(false));

  expect(screen.getAllByTestId("program-day-tile")).toHaveLength(2);
  expect(screen.getByLabelText("Upper Lower details").props.accessibilityValue).toEqual({
    text: "Day 1, Upper. Day 2, Rest day",
  });
  await fireEvent.press(screen.getByText("Accept"));
  await fireEvent.press(screen.getByText("Regenerate"));
  expect(onAccept).toHaveBeenCalledTimes(1);
  expect(onRegenerate).toHaveBeenCalledTimes(1);
});

test("only says that it is saved once it was accepted", async () => {
  await render(card(true));

  expect(screen.getByText("Saved")).toBeTruthy();
  expect(screen.queryByText("Regenerate")).toBeNull();
});
