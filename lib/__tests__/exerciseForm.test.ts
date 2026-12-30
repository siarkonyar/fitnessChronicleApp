/** Turning an exercise form into a log, and a copied log into a form. */
import {
  exerciseNameError,
  isValidExerciseName,
  measureOf,
  parseCopiedSets,
  toExerciseLog,
  toLoggedSets,
} from "@/lib/exerciseForm";
import { ExerciseLogSchema } from "@/types/types";

jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));

const bench = { setType: "normal", value: "60", reps: "9-10" } as const;

describe("toLoggedSets", () => {
  test.each(["kg", "lbs"] as const)("saves %s sets with reps", (measure) => {
    expect(toLoggedSets([bench], measure)).toEqual([{ ...bench, measure }]);
  });

  test.each(["time", "distance", "steps"] as const)(
    "saves %s sets without reps",
    (measure) => {
      expect(toLoggedSets([bench], measure)).toEqual([
        { measure, setType: "normal", value: "60" },
      ]);
    },
  );
});

describe("toExerciseLog", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test("saves today's date and the trimmed, lower-case name", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 30, 12));

    const log = toExerciseLog("  Barbell Row ", [bench], "kg");

    expect(log).toEqual({
      date: "2026-12-30",
      activity: "barbell row",
      sets: [{ ...bench, measure: "kg" }],
    });
    expect(ExerciseLogSchema.parse(log)).toEqual(log);
  });
});

describe("exercise names", () => {
  const log = (title: string) => toExerciseLog(title, [bench], "kg");

  test.each([
    ["", false],
    ["ab", false],
    ["  ab  ", false],
    ["abs", true],
    ["a".repeat(100), true],
    [` ${"a".repeat(100)} `, true],
    ["a".repeat(101), false],
    // Two characters long once it is in lower case.
    ["\u0130".repeat(51), false],
  ])("%j is valid: %s, as when it is read back", (title, isValid) => {
    expect(isValidExerciseName(title)).toBe(isValid);
    expect(ExerciseLogSchema.safeParse(log(title)).success).toBe(isValid);
  });

  test.each([
    ["  ", "Enter a name"],
    ["ab", "Use at least 3 letters"],
    ["abs", undefined],
    ["a".repeat(101), "Use at most 100 letters"],
  ])("says what is wrong with %j: %s", (title, error) => {
    expect(exerciseNameError(title, "Enter a name")).toBe(error);
  });
});

describe("measureOf", () => {
  test("is the unit of the first set", () => {
    expect(measureOf([{ measure: "steps" }, { measure: "kg" }])).toBe("steps");
  });

  test("is kg without a set or with an unknown unit", () => {
    expect(measureOf([])).toBe("kg");
    expect(measureOf([{ measure: "stone" }])).toBe("kg");
  });
});

describe("parseCopiedSets", () => {
  test("reads the sets of the route parameter", () => {
    const sets = [{ ...bench, measure: "lbs" }];
    expect(parseCopiedSets(JSON.stringify(sets))).toEqual(sets);
  });

  test("leaves out what is not a set", () => {
    const good = { ...bench, measure: "kg" };
    const param = JSON.stringify([
      null,
      good,
      "60",
      { measure: "stone", setType: "normal", value: "4" },
      { measure: "kg", setType: "normal", value: 60 },
    ]);

    expect(parseCopiedSets(param)).toEqual([good]);
  });

  test.each([undefined, "", "not json", '{"measure":"kg"}', "null"])(
    "gives no sets for %p",
    (param) => {
      expect(parseCopiedSets(param)).toEqual([]);
    },
  );
});
