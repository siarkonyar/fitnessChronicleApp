import { bubblePlacement } from "@/lib/bubblePlacement";

const VIEWPORT = { top: 100, bottom: 700 };
const SPACE = 90;

test.each([
  ["with room above the button", 300, "above"],
  ["with exactly enough room above", 190, "above"],
  ["when the button is near the top", 120, "below"],
  ["when the button is cut off at the top", 90, null],
  ["when the button is cut off at the bottom", 680, null],
  ["when the button is scrolled away", 900, null],
])("%s", (_name, top, expected) => {
  expect(bubblePlacement({ top, bottom: top + 36 }, VIEWPORT, SPACE)).toBe(
    expected,
  );
});
