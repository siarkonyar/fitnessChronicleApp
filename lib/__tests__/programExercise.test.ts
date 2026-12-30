/** What the exercise sheet of a program saves. */
import { toProgramExercise, weightUnitOf } from "@/lib/programExercise";
import { ProgramExerciseSchema } from "@/types/types";

jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));

test("saves the name in lower case and sets with reps but no weight", () => {
  const exercise = toProgramExercise(
    "  Barbell Row ",
    [
      { setType: "warmup", value: "40", reps: "12-15" },
      { setType: "drop", value: "0", reps: "8" },
    ],
    "lbs",
  );

  expect(exercise).toStrictEqual({
    activity: "barbell row",
    sets: [
      { measure: "lbs", setType: "warmup", reps: "12-15" },
      { measure: "lbs", setType: "drop", reps: "8" },
    ],
  });
  expect(ProgramExerciseSchema.safeParse(exercise).success).toBe(true);
});

// The number field turns to 0 when it is left empty.
test.each(["", "0", "00"])("saves reps left at %j as 1", (reps) => {
  const { sets } = toProgramExercise(
    "row",
    [{ setType: "normal", value: "0", reps }],
    "kg",
  );

  expect(sets).toStrictEqual([{ measure: "kg", setType: "normal", reps: "1" }]);
});

test.each(["10", "0-5"])("keeps %s reps", (reps) => {
  const { sets } = toProgramExercise(
    "row",
    [{ setType: "normal", value: "0", reps }],
    "kg",
  );

  expect(sets).toMatchObject([{ reps }]);
});

test.each([
  ["kg", "kg"],
  ["lbs", "lbs"],
  ["time", null],
] as const)("reads the unit of an exercise in %s as %s", (measure, unit) => {
  const sets = [
    { measure, setType: "normal" as const },
    { measure: "kg" as const, setType: "normal" as const },
  ];

  expect(weightUnitOf({ activity: "row", sets })).toBe(unit);
});

test("has no unit without sets or without an exercise", () => {
  expect(weightUnitOf({ activity: "row", sets: [] })).toBeNull();
  expect(weightUnitOf(undefined)).toBeNull();
});
