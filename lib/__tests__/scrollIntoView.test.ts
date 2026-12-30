/** How far to scroll so that a panel can be seen. */
import { offsetToShow } from "@/lib/scrollIntoView";

const PANEL = { top: 500, height: 240 };

test.each([
  ["stays put while the panel is in view", { offset: 400, visible: 400 }, null],
  ["shows the end of a panel below the view", { offset: 0, visible: 400 }, 348],
  ["shows the start of a panel above the view", { offset: 700, visible: 400 }, 492],
  ["shows the start of a panel that is too tall", { offset: 0, visible: 200 }, 492],
  ["stays at the start of a panel that is too tall", { offset: 492, visible: 200 }, null],
])("%s", (_name, view, expected) => {
  expect(offsetToShow({ ...PANEL, ...view })).toBe(expected);
});

test("does not scroll past the start of the content", () => {
  expect(offsetToShow({ top: 4, height: 240, offset: 50, visible: 400 })).toBe(0);
});

/** A header covers the first 100 of the page, so 300 of 400 can be seen. */
const BEHIND_A_HEADER = { covered: 100, visible: 300 };

test.each([
  ["stays put while the panel is below the header", { offset: 390 }, null],
  ["shows a panel that is behind the header", { offset: 420 }, 392],
  ["shows the end of a panel below the view", { offset: 0 }, 348],
])("with a header, %s", (_name, view, expected) => {
  expect(offsetToShow({ ...PANEL, ...BEHIND_A_HEADER, ...view })).toBe(expected);
});

test("goes no further than the start of the content below a header", () => {
  const panel = { top: 60, height: 100 };

  expect(offsetToShow({ ...panel, ...BEHIND_A_HEADER, offset: 50 })).toBe(0);
  expect(offsetToShow({ ...panel, ...BEHIND_A_HEADER, offset: 0 })).toBeNull();
});
