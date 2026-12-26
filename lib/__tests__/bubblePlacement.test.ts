import { bubblePlacement, bubbleRoom } from "@/lib/bubblePlacement";

const VIEWPORT = { top: 100, bottom: 700 };
const buttonAt = (top: number) => ({ top, bottom: top + 36 });

test.each([
  ["in the middle of the page", 300, { above: 200, below: 364 }],
  ["at the very top", 100, { above: 0, below: 564 }],
  ["cut off at the top", 90, null],
  ["cut off at the bottom", 680, null],
  ["scrolled away", 900, null],
])("finds the room around a button %s", (_name, top, expected) => {
  expect(bubbleRoom(buttonAt(top), VIEWPORT)).toEqual(expected);
});

test.each([
  ["above when it fits there", { above: 80, below: 500 }, "above"],
  ["below when there is no room above", { above: 79, below: 500 }, "below"],
  ["nowhere when it fits on neither side", { above: 79, below: 79 }, null],
])("puts the bubble %s", (_name, room, expected) => {
  expect(bubblePlacement(room, 80)).toBe(expected);
});
