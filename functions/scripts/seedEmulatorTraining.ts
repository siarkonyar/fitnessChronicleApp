/**
 * EMULATOR ONLY: fill an emulator user with made-up push / pull / legs
 * training: labels, programs, and twelve weeks of logs up to yesterday.
 *
 * Run (with `npm run emulators` up, from the repo root):
 *   npm --prefix functions run seed:training -- [uid]
 *
 * Without a uid it fills the account of the app's "Test sign-in" button.
 * Running it again replaces what it wrote before, whose document ids start
 * with "seed-". Other labels, programs, logs and day labels are kept, but the
 * account's streak and followed program change.
 */

import type { DocumentReference } from "firebase-admin/firestore";
import { fail, readProjectId } from "./emulatorProject.js";
import {
  isMissed,
  LABELS,
  loggedSets,
  plannedSets,
  PROGRAMS,
  TRAINING_WEEK,
  type LabelKey,
  type SeedDay,
} from "./pplSplit.js";

const WEEKS = 12;
const DAYS_PER_WEEK = 7;
const SESSION_HOUR = 18;
/** The account in lib/firebase/testSignIn.ts. */
const TEST_EMAIL = "tester@example.test";

// Without these variables the Admin SDK would write to the LIVE project.
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  fail(
    "The emulator hosts are not set, refusing to run against production.\n" +
      "Use `npm --prefix functions run seed:training`, which sets them.",
  );
}

const labelId = (key: LabelKey) => `seed-${key}`;

/** Local calendar date, as the app stores workout days. */
const toDateString = (date: Date): string =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

/** Monday is 0. */
const weekdayOf = (date: Date): number => (date.getDay() + 6) % DAYS_PER_WEEK;

const addDays = (date: Date, days: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, SESSION_HOUR);

/** As getISOWeek in lib/dateUtils.ts, which the app compares this with. */
const isoWeekOf = (date: Date): string => {
  const thursday = addDays(date, 3 - weekdayOf(date));
  const firstMonday = addDays(new Date(thursday.getFullYear(), 0, 4), 0);
  const weekOneStart = addDays(firstMonday, -weekdayOf(firstMonday));
  const days = Math.round((thursday.getTime() - weekOneStart.getTime()) / 86_400_000);
  const week = Math.floor(days / DAYS_PER_WEEK) + 1;
  return `${thursday.getFullYear()}-W${String(week).padStart(2, "0")}`;
};

interface Session {
  date: Date;
  week: number;
  day: SeedDay;
}

/** Every session of the past weeks. Today is left free to log. */
const pastSessions = (today: Date): Session[] => {
  const firstMonday = addDays(today, -weekdayOf(today) - (WEEKS - 1) * DAYS_PER_WEEK);
  const dayCount = (WEEKS - 1) * DAYS_PER_WEEK + weekdayOf(today);

  return Array.from({ length: dayCount }, (_, index) => index).flatMap((index) => {
    const week = Math.floor(index / DAYS_PER_WEEK);
    const weekday = index % DAYS_PER_WEEK;
    const day = TRAINING_WEEK[weekday];
    return day && !isMissed(week, weekday)
      ? [{ date: addDays(firstMonday, index), week, day }]
      : [];
  });
};

const toProgramDay = (day: SeedDay | null) =>
  day
    ? {
        isRestDay: false,
        label: LABELS[day.label],
        exercises: day.lifts.map((lift) => ({
          activity: lift.activity,
          sets: plannedSets(lift),
        })),
      }
    : { isRestDay: true };

const seedTraining = async (requestedUid: string | undefined): Promise<void> => {
  // Loaded only now, past the guard: importing it initialises the Admin app,
  // which reads the project from GCLOUD_PROJECT.
  process.env.GCLOUD_PROJECT ??= readProjectId();
  const { db, userDoc } = await import("../src/data/firestore.js");
  const { getAuth } = await import("firebase-admin/auth");

  const { uid } = requestedUid
    ? await getAuth().getUser(requestedUid)
    : await getAuth().getUserByEmail(TEST_EMAIL);
  const user = userDoc(uid);
  const today = addDays(new Date(), 0);
  const sessions = pastSessions(today);

  const stored = await Promise.all(
    ["labels", "programs", "fitnessLogs", "exerciseNames", "dayAssignments"].map(
      async (name) => (await user.collection(name).get()).docs,
    ),
  );
  const [, , , names, assignments] = stored;
  const isSeeded = (id: unknown) => typeof id === "string" && id.startsWith("seed-");

  const writer = db.bulkWriter();
  // A failed write rejects its own promise; close() alone would hide it.
  const writes: Promise<unknown>[] = [];
  const set = (ref: DocumentReference, data: object) =>
    writes.push(writer.set(ref, data));

  // An assignment has its date as its id, so its label tells who wrote it.
  stored
    .flat()
    .filter((entry) => isSeeded(entry.id) || isSeeded(entry.get("labelId")))
    .forEach((entry) => writes.push(writer.delete(entry.ref)));
  await writer.flush();

  const ownDates = new Set(
    assignments
      .filter((entry) => !isSeeded(entry.get("labelId")))
      .map((entry) => entry.get("date")),
  );
  const labelled = sessions.filter(({ date }) => !ownDates.has(toDateString(date)));
  const start = sessions[0].date;

  (Object.keys(LABELS) as LabelKey[]).forEach((key, index) =>
    set(user.collection("labels").doc(labelId(key)), {
      ...LABELS[key],
      dates: labelled
        .filter(({ day }) => day.label === key)
        .map(({ date }) => toDateString(date)),
      // The app lists the newest first: Push, Pull, Legs.
      createdAt: new Date(start.getTime() - (index + 1) * 60_000),
    }),
  );

  labelled.forEach(({ date, day }) =>
    set(user.collection("dayAssignments").doc(toDateString(date)), {
      date: toDateString(date),
      labelId: labelId(day.label),
      createdAt: date,
    }),
  );

  const logs = sessions.flatMap(({ date, week, day }) =>
    day.lifts.map((lift, index) => ({
      id: `seed-${toDateString(date)}-${index}`,
      date: toDateString(date),
      activity: lift.activity,
      ...(lift.notes ? { notes: lift.notes } : {}),
      sets: loggedSets(lift, week, index === 0),
      createdAt: new Date(date.getTime() + index * 12 * 60_000),
    })),
  );
  logs.forEach(({ id, ...log }) => set(user.collection("fitnessLogs").doc(id), log));

  const ownNames = new Set(
    names.filter((entry) => !isSeeded(entry.id)).map((entry) => entry.get("name")),
  );
  [...new Set(logs.map(({ activity }) => activity))]
    .filter((name) => !ownNames.has(name))
    .forEach((name) =>
      set(user.collection("exerciseNames").doc(`seed-${name.replaceAll(" ", "-")}`), {
        name,
        createdAt: start,
      }),
    );

  PROGRAMS.forEach(({ id, name, days }, index) =>
    set(user.collection("programs").doc(id), {
      name,
      days: days.map(toProgramDay),
      createdAt: new Date(start.getTime() - index * 60_000),
    }),
  );

  const last = sessions[sessions.length - 1].date;
  writes.push(
    writer.set(
      user,
      {
        streakWeeks: isoWeekOf(last) === isoWeekOf(today) ? WEEKS : WEEKS - 1,
        lastLoggedWeek: isoWeekOf(last),
        activeProgramId: PROGRAMS[0].id,
        activeProgramDay: weekdayOf(today),
        activeProgramDayDate: toDateString(today),
      },
      { merge: true },
    ),
  );

  await Promise.all([...writes, writer.close()]);
  console.log(
    `Wrote ${logs.length} logs in ${sessions.length} sessions, ` +
      `${Object.keys(LABELS).length} labels and ${PROGRAMS.length} programs for ${uid}.`,
  );
};

seedTraining(process.argv[2]).catch((error: unknown) =>
  fail(`Seeding failed: ${error instanceof Error ? error.message : String(error)}`),
);
