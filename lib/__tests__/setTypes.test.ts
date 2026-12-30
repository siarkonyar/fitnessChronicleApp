import { getSetType, numberNormalSets, SET_TYPES } from "@/lib/setTypes";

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
