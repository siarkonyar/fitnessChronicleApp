/** What a set's number fields accept, and how reps are written. */
import {
  formatReps,
  MAX_WHOLE_DIGITS,
  measureHasReps,
  parseDecimalInput,
  parseWholeInput,
} from "@/lib/setValues";

test.each([
  ["62.5", "62.5"],
  ["62,25", "62,25"],
  ["999", "999"],
  ["", ""],
  ["6a0", "60"],
])("a decimal field turns %p into %p", (typed, kept) => {
  expect(parseDecimalInput(typed)).toBe(kept);
});

test.each(["1000", "1.255", "1.2.3"])(
  "a decimal field refuses %p",
  (typed) => {
    expect(parseDecimalInput(typed)).toBeNull();
  },
);

test("a whole number field keeps up to three digits and nothing else", () => {
  expect(parseWholeInput("120")).toBe("120");
  expect(parseWholeInput("8 reps")).toBe("8");
  expect(parseWholeInput("1200")).toBeNull();
});

test.each(["8.5", "8,5", "8."])("a whole number field refuses %p", (typed) => {
  expect(parseWholeInput(typed)).toBeNull();
});

test("a decimal field can take longer numbers", () => {
  expect(parseDecimalInput("8500", 6)).toBe("8500");
  expect(parseDecimalInput("1234567", 6)).toBeNull();
});

test("steps and time may be longer than weights and distances", () => {
  expect(MAX_WHOLE_DIGITS).toEqual({
    kg: 3,
    lbs: 3,
    distance: 3,
    steps: 6,
    time: 6,
  });
});

test("writes a rep range with an en dash", () => {
  expect(formatReps("9-10")).toBe("9–10");
  expect(formatReps("20+")).toBe("20+");
});

test("only weights have reps", () => {
  expect(measureHasReps("kg")).toBe(true);
  expect(measureHasReps("lbs")).toBe(true);
  expect(measureHasReps("time")).toBe(false);
  expect(measureHasReps("distance")).toBe(false);
  expect(measureHasReps("steps")).toBe(false);
});
