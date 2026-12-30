import {
  getSetType,
  numberNormalSets,
  SET_TYPES,
  setTypesFor,
} from "@/lib/setTypes";
import { SET_UNITS, type Measure } from "@/lib/setValues";
import { SetSchema } from "@/types/types";

// types/types.ts loads Firestore for its Timestamp.
jest.mock("@react-native-firebase/firestore", () => ({
  __esModule: true,
  Timestamp: class {},
}));

test("lists the set types in the order of the set type sheet", () => {
  expect(
    SET_TYPES.map(({ id, mark, name, color }) => [id, mark, name, color]),
  ).toEqual([
    ["normal", "", "Normal", null],
    ["warmup", "W", "Warmup", "secondary"],
    ["failure", "F", "Failure", "highlight"],
    ["drop", "D", "Drop", "accentBlue"],
    ["pr", "PR", "Personal record", "success"],
    ["failedpr", "FPR", "Failed PR attempt", "danger"],
  ]);
});

test("finds a set type with its note", () => {
  expect(getSetType("failedpr").note).toBe("Attempted but couldn’t complete");
});

test("numbers normal sets only", () => {
  const sets = [
    { setType: "warmup" },
    { setType: "normal" },
    { setType: "drop" },
    { setType: "normal" },
  ] as const;

  expect(numberNormalSets(sets)).toEqual([0, 1, 1, 2]);
});

test.each(Object.keys(SET_UNITS) as Measure[])(
  "offers exactly the types that can be saved with %s",
  (measure) => {
    const canBeSaved = SET_TYPES.filter(
      ({ id }) => SetSchema.safeParse({ measure, setType: id }).success,
    );

    expect(setTypesFor(measure)).toEqual(canBeSaved);
  },
);
