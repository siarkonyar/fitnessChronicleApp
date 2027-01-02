import {
  PROGRAM_DAYS_AHEAD,
  programWidgetDays,
  summarizeSets,
  type ProgramWidgetData,
} from "@/lib/programWidget";

const reps = (...counts: string[]) =>
  counts.map((count) => ({
    measure: "kg" as const,
    setType: "normal" as const,
    reps: count,
  }));
const label = (id: string, symbol: string, description: string) => ({
  id,
  label: symbol,
  description,
});
const PUSH = label("push", "💪", "Push");
const LEGS = label("legs", "🦵", "Legs");
const PROGRAM = {
  id: "p",
  name: "Push Legs",
  days: [
    {
      isRestDay: false,
      label: PUSH,
      exercises: [{ activity: "bench press", sets: reps("8", "8") }],
    },
    { isRestDay: false, label: LEGS, exercises: [] },
    { isRestDay: true },
  ],
};
// A Thursday.
const TODAY = "2026-12-31";
const DATA: ProgramWidgetData = {
  today: TODAY,
  settings: {
    measure: "kg",
    activeProgramId: "p",
    activeProgramDay: 0,
    activeProgramDayDate: TODAY,
  },
  programs: [PROGRAM],
  labels: [PUSH, LEGS],
  assignments: [],
  logs: [],
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 31, 12) });
});
afterEach(() => {
  jest.useRealTimers();
});

test.each([
  [reps("8", "8", "8"), "3 × 8"],
  [reps("12", "10", "8"), "3 × 8–12"],
  [reps("8-10", "8-10"), "2 × 8–10"],
  [reps("8", ""), "2 sets"],
  [[{ measure: "time" as const, setType: "normal" as const, value: "60" }], "1 set"],
  [[], ""],
])("sums up sets %#", (sets, text) => {
  expect(summarizeSets(sets)).toBe(text);
});

test("shows today's workout and the next two days", () => {
  const content = programWidgetDays(DATA)[TODAY];

  expect(content).toMatchObject({
    kind: "program",
    program: "Push Legs",
    position: "Day 1 of 3",
    today: {
      title: "Push",
      symbol: "💪",
      exercises: [{ name: "Bench Press", sets: "2 × 8" }],
    },
    last: null,
    next: [
      { when: "Tomorrow", title: "Legs" },
      { when: "In 2 days", title: "Rest", symbol: "", exercises: [] },
    ],
  });
});

test("follows the program on the coming days", () => {
  const days = programWidgetDays(DATA);

  expect(Object.keys(days)).toHaveLength(PROGRAM_DAYS_AHEAD + 1);
  expect(days["2027-01-02"]).toMatchObject({
    position: "Day 3 of 3",
    today: null,
    last: { when: "Yesterday", title: "Legs", symbol: "🦵" },
  });
  expect(days["2027-01-03"]).toMatchObject({ position: "Day 1 of 3" });
});

test("names the last labelled day on a rest day", () => {
  const settings = { ...DATA.settings, activeProgramDay: 2 };
  const on = (assignments: ProgramWidgetData["assignments"]) =>
    programWidgetDays({ ...DATA, settings, assignments })[TODAY];

  expect(on([{ date: "2026-12-29", labelId: "push" }])).toMatchObject({
    today: null,
    last: { when: "Tuesday", title: "Push" },
  });
  expect(on([])).toMatchObject({ today: null, last: null });
});

test("keeps to the program after it was made shorter", () => {
  const settings = { ...DATA.settings, activeProgramDay: 4 };

  expect(programWidgetDays({ ...DATA, settings })[TODAY]).toMatchObject({
    position: "Day 2 of 3",
  });
});

test("shows the latest workouts without a program", () => {
  const log = (date: string, activity: string) => ({
    date,
    activity,
    sets: reps("8"),
  });
  const content = programWidgetDays({
    ...DATA,
    settings: { measure: "kg" },
    assignments: [{ date: "2026-12-30", labelId: "legs" }],
    logs: [
      log("2026-12-30", "squat"),
      log("2026-12-30", "Squat"),
      log("2026-12-22", "dips"),
    ],
  })[TODAY];

  expect(content).toMatchObject({
    kind: "recent",
    summary: "1 day trained",
    latest: {
      when: "Yesterday",
      title: "Legs",
      exercises: [{ name: "Squat", sets: "2 × 8" }],
    },
    earlier: { when: "22 Dec", title: "Workout", symbol: "" },
  });
  expect(content.kind === "recent" && content.week.map(({ state }) => state)).toEqual([
    "untrained", "untrained", "trained", "untrained", "coming", "coming", "coming",
  ]);
});

test("invites to choose a program when nothing is logged", () => {
  const settings = { measure: "kg" as const };

  expect(programWidgetDays({ ...DATA, settings })[TODAY]).toMatchObject({
    kind: "message",
    button: "Choose a program",
  });
});
