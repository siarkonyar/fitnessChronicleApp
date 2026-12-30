/** The torn-off calendar page: a band over a large number. */
import { CalendarIcon, type CalendarIconProps } from "@/components/ui/CalendarIcon";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { render, screen } from "@testing-library/react-native";
import React from "react";
import { accentedElements, readableText, type RenderedTree } from "./skeletonTestUtils";

const mockUseColorScheme = jest.fn();
jest.mock("@/hooks/useColorScheme", () => ({ useColorScheme: () => mockUseColorScheme() }));

const colors = async (scheme: "light" | "dark", on?: CalendarIconProps["on"]) => {
  mockUseColorScheme.mockReturnValue(scheme);
  await render(<CalendarIcon top="DEC" number={30} on={on} />);
  return {
    paper: screen.getByTestId("calendar-icon").props.style,
    band: screen.getByTestId("calendar-icon-band").props.style,
    ink: screen.getByText("30"),
    top: screen.getByText("DEC"),
  };
};

test.each([
  ["light", undefined, Colors.light.background, Colors.light.highlight, Colors.light.text],
  ["dark", "card", Colors.dark.inputBackground, Colors.dark.highlight, Colors.dark.text],
  ["light", "row", Colors.light.cardBackground, Colors.light.highlight, Colors.light.text],
  ["dark", "row", Colors.dark.cardBackground, Colors.dark.highlight, Colors.dark.text],
  ["light", "head", Colors.light.cardBackground, Colors.light.text, Colors.light.text],
  ["dark", "head", Colors.light.cardBackground, Colors.light.text, Colors.light.text],
] as const)("uses the %s colours on %s", async (scheme, on, paper, band, ink) => {
  const icon = await colors(scheme, on);

  expect(icon.paper).toEqual(expect.arrayContaining([{ backgroundColor: paper }]));
  expect(icon.band).toEqual(expect.arrayContaining([{ backgroundColor: band }]));
  expect(icon.ink).toHaveStyle({ color: ink });
  expect(icon.top).toHaveStyle({ color: Colors.light.cardBackground });
});

test("is sized and rounded in real pixels", async () => {
  mockUseColorScheme.mockReturnValue("light");
  await render(<CalendarIcon top="DEC" number={30} />);

  expect(screen.getByTestId("calendar-icon").props.className).toEqual(
    expect.stringContaining("w-[46px] h-[50px] rounded-[12px]"),
  );
  // text-2xl carries its own 32px line height; leading-8 would make it 28.
  expect(screen.getByText("30").props.className).not.toContain("leading-");
});

test("is one grey block inside a loading skeleton", async () => {
  mockUseColorScheme.mockReturnValue("light");
  await render(
    <SkeletonScope loading>
      <CalendarIcon top="DAY" number="1" />
    </SkeletonScope>,
  );
  const tree = screen.toJSON() as unknown as RenderedTree;

  expect(readableText(tree)).toEqual([]);
  expect(accentedElements(tree)).toEqual([]);
});
