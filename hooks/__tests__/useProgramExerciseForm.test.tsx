/** The state behind the exercise sheet of a program day. */
import { useProgramExerciseForm } from "@/hooks/useProgramExerciseForm";
import type { ProgramExercise } from "@/lib/programForm";
import { act, renderHook } from "@testing-library/react-native";

const mockGetDefaultMeasurement = jest.fn();
jest.mock("@/lib/offlineStorage", () => ({
  getDefaultRepType: () => Promise.resolve(false),
  getDefaultMeasurement: () => mockGetDefaultMeasurement(),
}));
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));

const ROW: ProgramExercise = {
  activity: "barbell row",
  sets: [
    { measure: "kg", setType: "warmup", reps: "12-15" },
    { measure: "kg", setType: "normal", reps: "9-10" },
  ],
};
/** With what the form does not show. */
const NOTED_ROW: ProgramExercise = {
  ...ROW,
  notes: "Slow on the way down",
  createdAt: new Date(0),
};
/** As the coach can make it. */
const PLANK: ProgramExercise = {
  activity: "plank",
  sets: [{ measure: "time", setType: "normal", value: "60" }],
};

async function renderForm(initial?: ProgramExercise) {
  const view = await renderHook(
    (props: { initial?: ProgramExercise }) =>
      useProgramExerciseForm(props.initial),
    { initialProps: { initial } },
  );
  await act(async () => {});
  return view;
}

beforeEach(() => {
  mockGetDefaultMeasurement.mockResolvedValue("lbs");
});

test("makes a new exercise in the user's default unit", async () => {
  const { result } = await renderForm();
  expect(result.current).toMatchObject({ title: "", isEditing: false });

  await act(async () => result.current.setTitle("Row"));
  await act(async () => result.current.sets.addSet());

  expect(result.current.exercise).toStrictEqual({
    activity: "row",
    sets: [{ measure: "lbs", setType: "normal", reps: "1" }],
  });
});

test("keeps the unit of the exercise being edited", async () => {
  const { result } = await renderForm(ROW);

  expect(result.current).toMatchObject({
    title: "Barbell Row",
    isEditing: true,
    hasChanged: false,
    exercise: ROW,
  });
});

test("stays as it is when another exercise is passed later", async () => {
  const { result, rerender } = await renderForm(ROW);

  await rerender({ initial: undefined });

  expect(result.current).toMatchObject({ isEditing: true, exercise: ROW });
});

test("says whether something changed", async () => {
  const { result } = await renderForm(ROW);

  await act(async () => result.current.sets.updateSet(1, { reps: "7-8" }));
  expect(result.current.hasChanged).toBe(true);
  await act(async () => result.current.sets.updateSet(1, { reps: "9-10" }));
  expect(result.current.hasChanged).toBe(false);

  await act(async () => result.current.setTitle("Seated Row"));
  expect(result.current.hasChanged).toBe(true);
  await act(async () => result.current.setTitle(" barbell Row"));
  expect(result.current.hasChanged).toBe(false);
});

test("keeps what it does not show when the sets change", async () => {
  const { result } = await renderForm(NOTED_ROW);
  expect(result.current.hasChanged).toBe(false);

  await act(async () => result.current.sets.updateSet(1, { reps: "7-8" }));

  expect(result.current.exercise).toStrictEqual({
    ...NOTED_ROW,
    sets: [ROW.sets[0], { ...ROW.sets[1], reps: "7-8" }],
  });
});

test("drops the notes of the old exercise when it is renamed", async () => {
  const { result } = await renderForm(NOTED_ROW);

  await act(async () => result.current.setTitle("Seated Row"));
  expect(result.current.exercise).toStrictEqual({
    ...ROW,
    activity: "seated row",
    createdAt: NOTED_ROW.createdAt,
  });

  await act(async () => result.current.setTitle(" barbell Row"));
  expect(result.current.exercise).toStrictEqual(NOTED_ROW);
  expect(result.current.hasChanged).toBe(false);
});

test("gives an exercise without reps one rep in the default unit", async () => {
  const { result } = await renderForm(PLANK);
  expect(result.current.hasChanged).toBe(false);

  await act(async () => result.current.setTitle("Side plank"));

  expect(result.current.hasChanged).toBe(true);
  expect(result.current.exercise).toStrictEqual({
    activity: "side plank",
    sets: [{ measure: "lbs", setType: "normal", reps: "1" }],
  });
});

test("shows a set left at 0 reps with the 1 it is saved with, once it closes", async () => {
  const { result } = await renderForm(ROW);
  await act(async () => result.current.sets.openSet(1));

  // Left alone while it is open: this may be the start of a number.
  await act(async () => result.current.sets.updateSet(1, { reps: "0" }));
  expect(result.current.sets.sets[1].reps).toBe("0");
  expect(result.current.exercise.sets[1]).toMatchObject({ reps: "1" });

  await act(async () => result.current.sets.openSet(0));
  expect(result.current.sets.sets[1].reps).toBe("1");
  expect(result.current.sets.sets[0].reps).toBe("12-15");
});
