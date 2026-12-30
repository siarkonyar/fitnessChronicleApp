/** The name, unit and sets of the Log and Edit Exercise forms. */
import { useExerciseForm, type SavedExercise } from "@/hooks/useExerciseForm";
import { act, renderHook } from "@testing-library/react-native";

jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));
jest.mock("@/lib/offlineStorage", () => ({
  getDefaultRepType: () => Promise.resolve(false),
}));

const row: SavedExercise = {
  activity: "barbell row",
  sets: [
    { measure: "lbs", setType: "warmup", value: "40", reps: "12-15" },
    { measure: "lbs", setType: "normal", value: "60" },
  ],
};

async function renderForm(initial?: SavedExercise) {
  const view = await renderHook(() => useExerciseForm(initial));
  await act(async () => {});
  return view.result;
}

test("starts empty, in kg", async () => {
  const form = await renderForm();

  expect(form.current).toMatchObject({ title: "", measure: "kg" });
  expect(form.current.sets.sets).toEqual([]);
});

test("starts with a copied exercise", async () => {
  const form = await renderForm(row);

  expect(form.current).toMatchObject({ title: "Barbell Row", measure: "lbs" });
  expect(form.current.sets.sets).toMatchObject([
    { setType: "warmup", value: "40", reps: "12-15" },
    { setType: "normal", value: "60", reps: "1" },
  ]);
});

test("keeps the figures when the unit is switched", async () => {
  const form = await renderForm(row);

  await act(async () => form.current.setMeasure("kg"));

  expect(form.current.measure).toBe("kg");
  expect(form.current.sets.sets.map(({ value }) => value)).toEqual(["40", "60"]);
});

test("takes over the sets and unit of a session, and keeps the name", async () => {
  const form = await renderForm({ activity: "DB row", sets: [] });

  await act(async () => form.current.loadSets(row.sets));

  expect(form.current).toMatchObject({ title: "DB Row", measure: "lbs" });
  expect(form.current.sets.sets).toHaveLength(2);
});

test("empties on reset", async () => {
  const form = await renderForm(row);

  await act(async () => form.current.reset());

  expect(form.current.title).toBe("");
  expect(form.current.sets.sets).toEqual([]);
});

describe("differsFrom", () => {
  test("is false for the exercise it was loaded from", async () => {
    const form = await renderForm(row);
    expect(form.current.differsFrom(row)).toBe(false);
  });

  test("follows the name, but not its spaces and capitals", async () => {
    const form = await renderForm(row);

    await act(async () => form.current.setTitle("Seated Row"));
    expect(form.current.differsFrom(row)).toBe(true);

    await act(async () => form.current.setTitle(" barbell Row "));
    expect(form.current.differsFrom(row)).toBe(false);
  });

  test("follows the unit", async () => {
    const form = await renderForm(row);

    await act(async () => form.current.setMeasure("kg"));
    expect(form.current.differsFrom(row)).toBe(true);

    await act(async () => form.current.setMeasure("lbs"));
    expect(form.current.differsFrom(row)).toBe(false);
  });

  test.each([
    ["value", { value: "65" }, { value: "60" }],
    ["reps", { reps: "8" }, { reps: "1" }],
    ["type", { setType: "failure" }, { setType: "normal" }],
  ] as const)("follows a set's %s", async (_name, change, original) => {
    const form = await renderForm(row);

    await act(async () => form.current.sets.updateSet(1, change));
    expect(form.current.differsFrom(row)).toBe(true);

    await act(async () => form.current.sets.updateSet(1, original));
    expect(form.current.differsFrom(row)).toBe(false);
  });

  test("follows an added and a removed set", async () => {
    const form = await renderForm(row);

    await act(async () => form.current.sets.addSet());
    expect(form.current.differsFrom(row)).toBe(true);

    await act(async () => form.current.sets.removeSet(2));
    expect(form.current.differsFrom(row)).toBe(false);
  });
});
