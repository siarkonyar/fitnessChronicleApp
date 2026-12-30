/** The Kg / Lbs pill. */
import UnitToggle from "@/components/exercise/UnitToggle";
import {
  readableText,
  type RenderedTree,
} from "@/components/ui/__tests__/skeletonTestUtils";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

let mockScheme: "light" | "dark" = "light";
jest.mock("@/hooks/useColorScheme", () => ({
  useColorScheme: () => mockScheme,
}));

afterEach(() => {
  mockScheme = "light";
});

test("marks the chosen unit and reports another", async () => {
  const onChange = jest.fn();
  await render(<UnitToggle value="kg" onChange={onChange} />);

  expect(
    screen.getByRole("button", { name: "Kg", selected: true }),
  ).toBeTruthy();
  await fireEvent.press(
    screen.getByRole("button", { name: "Lbs", selected: false }),
  );

  expect(onChange).toHaveBeenCalledWith("lbs");
});

test.each([
  ["light", Colors.light.cardBackground],
  ["dark", Colors.dark.inputBackground],
] as const)("raises the chosen unit in %s mode", async (scheme, color) => {
  mockScheme = scheme;
  await render(<UnitToggle value="lbs" onChange={jest.fn()} />);

  expect(screen.getByRole("button", { name: "Lbs" })).toHaveStyle({
    backgroundColor: color,
  });
});

test("cannot be used while loading", async () => {
  const onChange = jest.fn();
  await render(
    <SkeletonScope loading>
      <UnitToggle value="kg" onChange={onChange} />
    </SkeletonScope>,
  );

  expect(readableText(screen.toJSON() as unknown as RenderedTree)).toEqual([]);
  await fireEvent.press(screen.getByText("Lbs", { includeHiddenElements: true }));
  expect(onChange).not.toHaveBeenCalled();
});
