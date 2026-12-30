/** The round mark in front of a set. */
import SetMark from "@/components/exercise/SetMark";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import type { SetType } from "@/lib/setTypes";
import { render, screen } from "@testing-library/react-native";
import React from "react";

const MARKS: [SetType, string, string][] = [
  ["normal", "2", `${Colors.light.text}0F`],
  ["warmup", "W", `${Colors.light.secondary}3D`],
  ["failure", "F", `${Colors.light.highlight}3D`],
  ["drop", "D", `${Colors.light.accentBlue}3D`],
  ["pr", "PR", `${Colors.light.success}3D`],
  ["failedpr", "FPR", `${Colors.light.danger}3D`],
];

test.each(MARKS)(
  "marks a %s set with %s on its tint",
  async (setType, mark, tint) => {
    await render(<SetMark setType={setType} number={2} />);

    expect(screen.getByText(mark)).toBeTruthy();
    expect(screen.getByTestId("set-mark")).toHaveStyle({
      backgroundColor: tint,
    });
  },
);

test("is a 24 pixel circle", async () => {
  await render(<SetMark setType="normal" number={1} />);

  expect(screen.getByTestId("set-mark").props.className).toEqual(
    expect.stringContaining("min-w-[24px] h-[24px] px-[6px] rounded-[12px]"),
  );
});

test("is a plain block inside a loading skeleton", async () => {
  await render(
    <SkeletonScope loading>
      <SetMark setType="warmup" number={0} />
    </SkeletonScope>,
  );

  expect(
    screen.getByTestId("set-mark", { includeHiddenElements: true }),
  ).toHaveStyle({
    backgroundColor: Colors.light.skeleton,
  });
});
