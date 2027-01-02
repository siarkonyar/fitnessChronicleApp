import { daysBetween, timestampToMillis } from "@/lib/dateUtils";
import { toStoredName } from "@/lib/exerciseNames";
import { formatReps } from "@/lib/setValues";
import { computeProgramDay, toTitleCase } from "@/lib/utils";
import type {
  DayWithIdSchema,
  ExerciseLogSchema,
  LabelWithIdSchema,
  ProgramWithIdSchema,
  SetSchema,
  UserSettingsSchema,
} from "@/types/types";
import type {
  DatedWorkout,
  ProgramWidgetContent,
  WidgetExercise,
  WidgetWorkout,
} from "@/widgets/programTypes";
import type { z } from "zod";

type Program = z.infer<typeof ProgramWithIdSchema>;
type WorkoutSet = z.infer<typeof SetSchema>;
type Log = z.infer<typeof ExerciseLogSchema>;

/** Android draws from these until the app is opened again. */
export const PROGRAM_DAYS_AHEAD = 13;
const DAYS_IN_WEEK = 7;
const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const WEEKDAYS = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
];

export interface ProgramWidgetData {
  today: string;
  settings: z.infer<typeof UserSettingsSchema>;
  programs: Program[];
  labels: z.infer<typeof LabelWithIdSchema>[];
  assignments: Pick<z.infer<typeof DayWithIdSchema>, "date" | "labelId">[];
  /** Those not sent yet included. */
  logs: Pick<Log, "date" | "activity" | "sets" | "createdAt">[];
}

const addDays = (date: string, days: number): string => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day + days, 12).toLocaleDateString("en-CA");
};

/** 0 for Monday. */
const weekdayOf = (date: string): number =>
  (new Date(`${date}T12:00:00`).getDay() + 6) % DAYS_IN_WEEK;

/** Such as "4 × 8", "3 × 8–12" or "3 sets" when there are no reps. */
export const summarizeSets = (sets: WorkoutSet[]): string => {
  if (sets.length === 0) return "";
  const reps = sets.map((set) => ("reps" in set ? (set.reps ?? "") : ""));
  const counts = reps.flatMap((text) => (text.match(/\d+/g) ?? []).map(Number));
  if (reps.some((text) => !/\d/.test(text))) {
    return sets.length === 1 ? "1 set" : `${sets.length} sets`;
  }
  const range = [...new Set([Math.min(...counts), Math.max(...counts)])];
  return `${sets.length} × ${formatReps(range.join("-"))}`;
};

const mondayOf = (date: string): string => addDays(date, -weekdayOf(date));

const countDays = (count: number): string =>
  `${count} ${count === 1 ? "day" : "days"}`;

/** For a day of this week or the last one. */
const whenPast = (date: string, today: string): string => {
  const ago = daysBetween(date, today);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  const weekday = WEEKDAYS[weekdayOf(date)];
  return date < mondayOf(today) ? `Last ${weekday}` : weekday;
};

const toWorkout = (program: Program, index: number): WidgetWorkout | undefined => {
  const day = program.days[index];
  if (day.isRestDay) return undefined;
  return {
    title: day.label?.description ?? `Day ${index + 1}`,
    symbol: day.label?.label ?? "",
    exercises: (day.exercises ?? []).map(({ activity, sets }) => ({
      name: toTitleCase(activity),
      sets: summarizeSets(sets),
    })),
  };
};

/** The exercises of one day, each once, in the order they were logged. */
const toExercises = (logs: ProgramWidgetData["logs"]): WidgetExercise[] => {
  const setsByName = [...logs]
    // One that was not sent yet has no time and is the newest.
    .sort(
      (a, b) =>
        (timestampToMillis(a.createdAt) || Infinity) -
        (timestampToMillis(b.createdAt) || Infinity) || 0,
    )
    .reduce((all, { activity, sets }) => {
      const name = toStoredName(activity);
      return new Map(all).set(name, [...(all.get(name) ?? []), ...sets]);
    }, new Map<string, WorkoutSet[]>());
  return [...setsByName].map(([name, sets]) => ({
    name: toTitleCase(name),
    sets: summarizeSets(sets),
  }));
};

/** What the program widget shows today and on each of the coming days. */
export function programWidgetDays(
  data: ProgramWidgetData,
): Record<string, ProgramWidgetContent> {
  const { today, settings, programs, assignments, logs } = data;
  const labelById = new Map(data.labels.map((label) => [label.id, label]));
  const labelByDate = new Map(
    assignments.flatMap(({ date, labelId }) => {
      const label = labelById.get(labelId);
      return label ? [[date, label] as const] : [];
    }),
  );
  const program = programs.find(({ id }) => id === settings.activeProgramId);
  const trainedDates = [...new Set(logs.map(({ date }) => date))]
    .sort()
    .reverse();

  const programContent = (
    active: Program,
    date: string,
  ): ProgramWidgetContent => {
    const count = active.days.length;
    const start = computeProgramDay(settings, active) ?? 0;
    const indexOn = (day: string) =>
      (((start + daysBetween(today, day)) % count) + count) % count;
    const index = indexOn(date);
    const workout = toWorkout(active, index);

    /** The latest day before this one with a workout, within a week. */
    const findLast = () => {
      for (let ago = 1; ago <= DAYS_IN_WEEK; ago += 1) {
        const day = addDays(date, -ago);
        const label = labelByDate.get(day);
        const when = whenPast(day, date);
        if (label) {
          return { when, title: label.description, symbol: label.label };
        }
        // Days to come have no label in the calendar yet.
        const planned = day >= today ? toWorkout(active, indexOn(day)) : undefined;
        if (planned) {
          return { when, title: planned.title, symbol: planned.symbol };
        }
      }
      return undefined;
    };

    return {
      kind: "program",
      program: active.name,
      position: `Day ${index + 1} of ${count}`,
      today: workout,
      last: workout ? undefined : findLast(),
      next: [1, 2].map((ahead) => ({
        when: ahead === 1 ? "Tomorrow" : `In ${ahead} days`,
        ...(toWorkout(active, indexOn(addDays(date, ahead))) ?? {
          title: "Rest",
          symbol: "",
          exercises: [],
        }),
      })),
    };
  };

  const recentContent = (
    date: string,
    recentDates: string[],
  ): ProgramWidgetContent => {
    const toDated = (day: string): DatedWorkout => ({
      when: whenPast(day, date),
      title: labelByDate.get(day)?.description ?? "Workout",
      symbol: labelByDate.get(day)?.label ?? "",
      exercises: toExercises(logs.filter((log) => log.date === day)),
    });
    const week = WEEKDAY_LETTERS.map((letter, weekday) => {
      const day = addDays(mondayOf(date), weekday);
      const isComing = day > date;
      return {
        letter,
        state: isComing
          ? ("coming" as const)
          : trainedDates.includes(day)
            ? ("trained" as const)
            : ("untrained" as const),
        symbol: isComing ? "" : (labelByDate.get(day)?.label ?? ""),
      };
    });
    const trained = week.filter(({ state }) => state === "trained").length;
    return {
      kind: "recent",
      summary:
        trained > 0
          ? `${countDays(trained)} trained`
          : `${countDays(recentDates.length)} last week`,
      week,
      latest: toDated(recentDates[0]),
      earlier: recentDates.slice(1, 3).map(toDated),
    };
  };

  const contentOn = (date: string): ProgramWidgetContent => {
    if (program && program.days.length > 0) return programContent(program, date);
    // Workouts from before last week say nothing about now.
    const lastMonday = addDays(mondayOf(date), -DAYS_IN_WEEK);
    const recentDates = trainedDates.filter((day) => day >= lastMonday);
    if (recentDates.length > 0) return recentContent(date, recentDates);
    return {
      kind: "message",
      title: "No program yet",
      text: "Follow one and each day’s workout shows up here.",
      button: "Choose a program",
    };
  };

  return Object.fromEntries(
    Array.from({ length: PROGRAM_DAYS_AHEAD + 1 }, (_, ahead) => {
      const date = addDays(today, ahead);
      return [date, contentOn(date)];
    }),
  );
}
