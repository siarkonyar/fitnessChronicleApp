/** The days of an open program form, from what was saved to what is saved. */
import {
  addDay,
  chooseLabel,
  loadDays,
  removeDay,
  removeExercise,
  saveExercise,
  toggleRestDay,
  toSavedDays,
  type ProgramDay,
  type ProgramExercise,
} from "@/lib/programForm";

jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));

const exercise = (activity: string): ProgramExercise => ({
  activity,
  sets: [{ measure: "kg", setType: "normal", reps: "9-10" }],
});
const BENCH = { ...exercise("bench press"), notes: "Slow on the way down" };
const PRESS = exercise("overhead press");
const ROW = exercise("barbell row");

const PUSH: ProgramDay = {
  isRestDay: false,
  label: { label: "💪", description: "Push", muscleGroups: ["chest"] },
  exercises: [BENCH, PRESS],
};
const REST: ProgramDay = { isRestDay: true };
const EMPTY: ProgramDay = { isRestDay: false };
const PULL = { label: "🎣", description: "Pull" };

test("saves untouched days as they were, extra fields included", () => {
  const days = [PUSH, REST, EMPTY, { ...EMPTY, exercises: [] }];

  expect(toSavedDays(loadDays(days).days)).toStrictEqual(days);
});

test("gives every day and exercise an id of its own, and saves none", () => {
  const form = saveExercise(addDay(loadDays([PUSH, PUSH])), 0, null, ROW);

  const ids = form.days.flatMap((day) => [
    day.id,
    ...(day.exercises ?? []).map(({ id }) => id),
  ]);
  expect(new Set(ids).size).toBe(8);
  expect(JSON.stringify(toSavedDays(form.days))).not.toContain('"id"');
});

test("does not give an id again after a removal", () => {
  const form = loadDays([PUSH, REST]);
  const lastId = form.days[1].id;

  const changed = addDay(removeDay(form, lastId));

  expect(changed.days[1].id).not.toBe(lastId);
});

test("adds a workout day without a label at the end", () => {
  const form = addDay(loadDays([REST]));

  expect(toSavedDays(form.days)).toStrictEqual([REST, { isRestDay: false }]);
});

test("removes only the day that was asked for", () => {
  const form = loadDays([PUSH, REST, EMPTY]);

  const changed = removeDay(form, form.days[1].id);

  expect(toSavedDays(changed.days)).toStrictEqual([PUSH, EMPTY]);
  expect(changed.days[1]).toBe(form.days[2]);
});

test("puts only the symbol and name of a chosen label on the day", () => {
  const form = loadDays([PUSH, EMPTY]);
  const label = { id: "pull", dates: ["2026-12-21"], ...PULL };

  const changed = chooseLabel(form, form.days[0].id, label);

  expect(toSavedDays(changed.days)).toStrictEqual([
    { ...PUSH, label: PULL },
    EMPTY,
  ]);
});

describe("a rest day", () => {
  test("is saved without its label and exercises", () => {
    const form = loadDays([PUSH]);

    const changed = toggleRestDay(form, form.days[0].id);

    expect(toSavedDays(changed.days)).toStrictEqual([REST]);
  });

  test("gets both back when it is turned back", () => {
    const form = loadDays([PUSH]);
    const { id } = form.days[0];

    const changed = toggleRestDay(toggleRestDay(form, id), id);

    expect(toSavedDays(changed.days)).toStrictEqual([PUSH]);
  });

  test("becomes a workout day with the label chosen for it", () => {
    const form = loadDays([PUSH, REST]);
    const [push, rest] = form.days;

    const changed = chooseLabel(
      chooseLabel(toggleRestDay(form, push.id), push.id, PULL),
      rest.id,
      PULL,
    );

    expect(toSavedDays(changed.days)).toStrictEqual([
      { ...PUSH, label: PULL },
      { isRestDay: false, label: PULL },
    ]);
  });
});

describe("exercises", () => {
  test("are added at the end of their day", () => {
    const form = loadDays([EMPTY, PUSH]);

    const changed = saveExercise(
      saveExercise(form, form.days[0].id, null, ROW),
      form.days[1].id,
      null,
      ROW,
    );

    expect(toSavedDays(changed.days)).toStrictEqual([
      { isRestDay: false, exercises: [ROW] },
      { ...PUSH, exercises: [BENCH, PRESS, ROW] },
    ]);
  });

  test("are replaced in their place, and keep their id", () => {
    const form = loadDays([PUSH]);
    const [day] = form.days;
    const pressId = day.exercises?.[1].id ?? -1;

    const changed = saveExercise(form, day.id, pressId, ROW);

    expect(toSavedDays(changed.days)[0].exercises).toStrictEqual([BENCH, ROW]);
    expect(changed.days[0].exercises?.[1].id).toBe(pressId);
  });

  test("are removed by id", () => {
    const form = loadDays([PUSH]);
    const [day] = form.days;

    const changed = removeExercise(form, day.id, day.exercises?.[0].id ?? -1);

    expect(toSavedDays(changed.days)[0].exercises).toStrictEqual([PRESS]);
  });
});
