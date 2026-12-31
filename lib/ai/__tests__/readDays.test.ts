import {
  calendarPagesOf,
  datesOf,
  monthRange,
  monthsOf,
  readRangeOf,
  stripRangeOf,
} from "../readDays";

const range = (startDate: string, endDate: string) => ({ startDate, endDate });

test("lists the days of a range across the end of a year", () => {
  expect(datesOf(range("2025-12-30", "2026-01-02"))).toEqual([
    "2025-12-30", "2025-12-31", "2026-01-01", "2026-01-02",
  ]);
  expect(datesOf(range("2026-01-02", "2026-01-01"))).toEqual([]);
});

test("lists months and knows how long each is", () => {
  expect(monthsOf(range("2025-11-20", "2026-02-01"))).toEqual([
    "2025-11", "2025-12", "2026-01", "2026-02",
  ]);
  expect(monthRange("2028-02-10")).toEqual(range("2028-02-01", "2028-02-29"));
});

describe("calendarPagesOf", () => {
  test("puts about a month on one page of whole weeks from Sunday", () => {
    const pages = calendarPagesOf(range("2026-12-01", "2026-12-31"));

    expect(pages).toHaveLength(1);
    expect(pages[0].days).toHaveLength(35);
    // The first of December 2026 is a Tuesday.
    expect(pages[0].days.slice(0, 3)).toEqual([null, null, "2026-12-01"]);
  });

  test("gives a longer range a page for each of its last three months", () => {
    const pages = calendarPagesOf(range("2026-06-10", "2026-12-15"));

    expect(pages.map(({ key }) => key)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(pages[2].days.filter(Boolean).at(-1)).toBe("2026-12-15");
  });
});

describe("stripRangeOf", () => {
  const TODAY = "2026-12-31";

  test.each([
    ["a year", range("2026-01-01", TODAY)],
    ["a week", range("2026-12-25", TODAY)],
    ["a range that ends after today", range("2026-12-01", "2027-01-31")],
  ])("is the last 30 days for %s", (_, read) => {
    const strip = stripRangeOf(read, TODAY);

    expect(strip).toEqual(range("2026-12-02", TODAY));
    expect(datesOf(strip)).toHaveLength(30);
  });

  test("ends with an older range", () => {
    expect(stripRangeOf(range("2026-01-01", "2026-03-31"), TODAY)).toEqual(
      range("2026-03-02", "2026-03-31"),
    );
  });
});

test("reads the last usable dates of the workouts step", () => {
  expect(readRangeOf([{ step: "thinking" }])).toBeNull();
  expect(readRangeOf([{ step: "readingWorkouts", ...range("2026-12-05", "2026-12-01") }])).toBeNull();
  expect(
    readRangeOf([
      { step: "readingWorkouts", ...range("2026-11-01", "2026-11-30") },
      { step: "readingWorkouts", ...range("2026-12-01", "2026-12-31") },
      { step: "thinking" },
    ]),
  ).toEqual(range("2026-12-01", "2026-12-31"));
});
