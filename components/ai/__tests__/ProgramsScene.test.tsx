/** The deck of programs that the coach goes through. */
import { ProgramsScene } from "@/components/ai/scenes/ProgramsScene";
import { useQuery } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react-native";
import React from "react";

jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("@/lib/queries/program", () => ({ programsQuery: jest.fn() }));
jest.mock("@tanstack/react-query", () => ({ useQuery: jest.fn() }));

const program = (id: string, dayCount: number) => ({
  id,
  name: `Program ${id}`,
  days: Array.from({ length: dayCount }, () => ({ isRestDay: true })),
});

const givePrograms = (data: unknown) =>
  jest.mocked(useQuery).mockReturnValue({ data } as never);

test("shows the user's first three programs that have days", async () => {
  givePrograms([program("a", 3), program("b", 0), ...["c", "d", "e"].map((id) => program(id, 2))]);
  await render(<ProgramsScene />);

  expect(screen.getAllByText(/^Program/)).toHaveLength(3);
  expect(screen.queryByText("Program b")).toBeNull();
  expect(screen.queryByText("Program e")).toBeNull();
});

test.each([[undefined], [[]]])("shows blank cards for %p", async (data) => {
  givePrograms(data);
  await render(<ProgramsScene />);

  expect(screen.getAllByTestId("program-day-row")).toHaveLength(3);
});
