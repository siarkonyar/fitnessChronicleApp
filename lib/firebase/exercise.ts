import {
  ExerciseLogSchema,
  ExerciseLogWithIdSchema,
  ExerciseNameListWithIdSchema,
} from "@/types/types";
import { getAuth } from "@react-native-firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "@react-native-firebase/firestore";
import { z } from "zod";
import { isSameExerciseName } from "../exerciseNames";
import { getISOWeek, getPreviousWeek } from "../dateUtils";
import type { QueryResult } from "./firestoreTypes";
import { readDocuments } from "./readDocuments";

const GetCurrentUserId = () => {
  const user = getAuth().currentUser;
  if (!user) throw new Error("User not authenticated");
  return user.uid;
};

type ExerciseLog = z.infer<typeof ExerciseLogSchema>;

const userDocument = (userId: string) => doc(getFirestore(), "users", userId);

const fitnessLogs = (userId: string) =>
  collection(getFirestore(), "users", userId, "fitnessLogs");

const fitnessLog = (userId: string, logId: string) =>
  doc(getFirestore(), "users", userId, "fitnessLogs", logId);

const exerciseNames = (userId: string) =>
  collection(getFirestore(), "users", userId, "exerciseNames");

/** An id for a log that is not saved yet. Needs no connection. */
export const newExerciseLogId = (): string =>
  doc(fitnessLogs(GetCurrentUserId())).id;

export const isSignedInAs = (userId: string): boolean =>
  getAuth().currentUser?.uid === userId;

export interface AddExerciseLogOptions {
  /** From newExerciseLogId. Saving the same id again replaces the log. */
  id?: string;
  /** When the user logged it, if it could not be saved right then. */
  loggedAt?: Date;
}

export const addExerciseLog = async (
  exerciseLog: ExerciseLog,
  { id = newExerciseLogId(), loggedAt = new Date() }: AddExerciseLogOptions = {},
) => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");
  const exerciseName = exerciseLog.activity;

  const userRef = userDocument(userId);
  const namesRef = exerciseNames(userId);
  const userDoc = await getDoc(userRef);
  const sameName: QueryResult = await getDocs(
    query(namesRef, where("name", "==", exerciseName), limit(1)),
  );
  const { streakWeeks = 0, lastLoggedWeek = "" } = userDoc.data() ?? {};

  // All or nothing. If the log were saved and the rest refused, the user would
  // be told it failed, and would log it a second time.
  const batch = writeBatch(getFirestore());

  batch.set(fitnessLog(userId, id), {
    ...exerciseLog,
    createdAt: serverTimestamp(),
  });

  // The week of logging counts. A log that was kept on the phone may come after
  // one of a later week, which has already moved the streak on.
  const currentWeek = getISOWeek(loggedAt);
  if (lastLoggedWeek < currentWeek) {
    const prevWeek = getPreviousWeek(currentWeek);
    batch.set(
      userRef,
      {
        streakWeeks: lastLoggedWeek === prevWeek ? streakWeeks + 1 : 1,
        lastLoggedWeek: currentWeek,
      },
      { merge: true },
    );
  }

  if (sameName.empty) {
    batch.set(doc(namesRef), {
      name: exerciseName,
      createdAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return id;
};

export const getExerciseLogByDate = async (date: string) => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");

  const snapshot: QueryResult = await getDocs(
    query(fitnessLogs(userId), where("date", "==", date)),
  );
  return readDocuments(
    ExerciseLogWithIdSchema,
    snapshot.docs,
    "fitnessLogs",
  );
};

export const getExerciseLogsByDateRange = async (
  startDate: string,
  endDate: string,
) => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");

  const snapshot: QueryResult = await getDocs(
    query(
      fitnessLogs(userId),
      where("date", ">=", startDate),
      where("date", "<=", endDate),
      limit(200),
    ),
  );

  const logs = readDocuments(
    ExerciseLogWithIdSchema,
    snapshot.docs,
    "fitnessLogs",
  );

  // Extract unique dates from logs
  const uniqueDatesSet = new Set<string>();
  logs.forEach((log) => {
    if (log.date) uniqueDatesSet.add(log.date);
  });

  const uniqueDates = Array.from(uniqueDatesSet).sort(); // Sort ascending

  return {
    logs,
    uniqueDates,
  };
};

export const getExerciseLogsByMonth = async (month: string) => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");

  const startDate = `${month}-01`;

  const [year, monthNum] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNum, 0).getDate();

  const endDate = `${month}-${lastDay.toString().padStart(2, "0")}`; // e.g. "2025-08-31"

  const snapshot: QueryResult = await getDocs(
    query(
      fitnessLogs(userId),
      where("date", ">=", startDate),
      where("date", "<=", endDate),
    ),
  );

  const logs = readDocuments(
    ExerciseLogWithIdSchema,
    snapshot.docs,
    "fitnessLogs",
  );

  // Extract unique dates from logs
  const uniqueDatesSet = new Set<string>();
  logs.forEach((log) => {
    if (log.date) uniqueDatesSet.add(log.date);
  });

  const uniqueDates = Array.from(uniqueDatesSet).sort(); // Sort ascending

  return {
    logs,
    uniqueDates,
  };
};

export const getExerciseLogById = async (logId: string) => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");

  const snapshot = await getDoc(fitnessLog(userId, logId));

  if (!snapshot.exists()) {
    throw new Error("Fitness log not found.");
  }

  return ExerciseLogWithIdSchema.parse({
    id: snapshot.id,
    ...snapshot.data(),
  });
};

export const deleteExerciseLog = async (logId: string) => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");

  const logRef = fitnessLog(userId, logId);

  const logDoc = await getDoc(logRef);

  if (!logDoc.exists()) {
    throw new Error("Fitness log not found.");
  }

  return deleteDoc(logRef);
};

export const editExerciseLog = async (logId: string, data: ExerciseLog) => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");

  const log = fitnessLog(userId, logId);

  const logDoc = await getDoc(log);

  if (!logDoc.exists()) {
    throw new Error("Fitness log not found.");
  }
  await updateDoc(log, data);
  return {
    id: logId,
    message: "Fitness log updated successfully!",
  };
};

export const getAllExerciseNames = async () => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");

  const snapshot: QueryResult = await getDocs(exerciseNames(userId));

  const names = readDocuments(
    ExerciseNameListWithIdSchema,
    snapshot.docs,
    "exerciseNames",
  );

  return names;
};

/** Firestore's limit for the values of one "in" filter. */
const MAX_IN_VALUES = 30;

/**
 * The newest logs of one exercise, up to maxCount of them.
 *
 * @param names Every form in which its name may be stored: Firestore compares
 * capital letters, and old versions saved the name as it was typed.
 */
export const getLatestExercisesByName = async (
  names: readonly string[],
  maxCount = 4,
  /** How many to read for that. More, once some could not be read. */
  readCount = maxCount,
): Promise<z.infer<typeof ExerciseLogWithIdSchema>[]> => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");

  const orderedSnapshot: QueryResult = await getDocs(
    query(
      fitnessLogs(userId),
      where("activity", "in", names.slice(0, MAX_IN_VALUES)),
      orderBy("createdAt", "desc"),
      limit(readCount),
    ),
  );

  const logs = readDocuments(
    ExerciseLogWithIdSchema,
    orderedSnapshot.docs,
    "fitnessLogs",
  );

  // Older logs take the place of those that cannot be read. A short answer
  // would mean that there are no more.
  const missing = maxCount - logs.length;
  const mayHaveMore = orderedSnapshot.docs.length >= readCount;
  return missing > 0 && mayHaveMore
    ? getLatestExercisesByName(names, maxCount, readCount + missing)
    : logs.slice(0, maxCount);
};

/**
 * Forgets a remembered exercise name, so it stops being suggested.
 *
 * Deletes by the name itself, not a document id: the suggestion list only
 * knows the text. Every stored form of that name goes, whatever its capital
 * letters, and past logs of the exercise are left alone.
 */
export const deleteExerciseName = async (name: string) => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");

  const snapshot: QueryResult = await getDocs(exerciseNames(userId));
  const forms = snapshot.docs.filter((entry) =>
    isSameExerciseName(String(entry.data().name), name),
  );

  if (forms.length === 0) {
    throw new Error("Exercise name not found.");
  }

  const batch = writeBatch(getFirestore());

  const deletedNames: string[] = [];

  forms.forEach((entry) => {
    batch.delete(entry.ref);
    deletedNames.push(entry.data().name as string);
  });

  await batch.commit();

  return {
    deletedNames,
    message: "Exercise name deleted successfully!",
  };
};

export const syncOfflineExercises = async (exerciseLogs: ExerciseLog[]) => {
  const userId = GetCurrentUserId();
  if (!userId) throw new Error("User not authenticated");
  if (exerciseLogs.length === 0) return;

  const orderedSnapshot: QueryResult = await getDocs(
    query(fitnessLogs(userId), orderBy("createdAt", "desc"), limit(1)),
  );

  const lastExercise = readDocuments(
    ExerciseLogWithIdSchema,
    orderedSnapshot.docs,
    "fitnessLogs",
  );

  if (
    lastExercise.length > 0 &&
    lastExercise[0].createdAt &&
    new Date().getTime() - lastExercise[0].createdAt.getTime() < 10000
  ) {
    throw new Error("Last offline log made less then 10 seconds ago.");
  }

  const batch = writeBatch(getFirestore());
  const exerciseNamesToAdd = new Set<string>();

  for (const exerciseLog of exerciseLogs) {
    batch.set(doc(fitnessLogs(userId)), {
      ...exerciseLog,
      createdAt: serverTimestamp(),
    });

    exerciseNamesToAdd.add(exerciseLog.activity);
  }

  await batch.commit();

  const userRef = userDocument(userId);
  const userDoc = await getDoc(userRef);

  const { streakWeeks = 0, lastLoggedWeek = "" } = userDoc.data() ?? {};

  const currentWeek = getISOWeek(new Date());

  if (lastLoggedWeek !== currentWeek) {
    const prevWeek = getPreviousWeek(currentWeek);
    const newStreak = lastLoggedWeek === prevWeek ? streakWeeks + 1 : 1;

    await setDoc(
      userRef,
      { streakWeeks: newStreak, lastLoggedWeek: currentWeek },
      { merge: true },
    );
  }

  // Handle exercise names
  const namesRef = exerciseNames(userId);

  const namesBatch = writeBatch(getFirestore());

  for (const exerciseName of exerciseNamesToAdd) {
    const snapshot: QueryResult = await getDocs(
      query(namesRef, where("name", "==", exerciseName), limit(1)),
    );

    if (snapshot.empty) {
      namesBatch.set(doc(namesRef), {
        name: exerciseName,
        createdAt: serverTimestamp(),
      });
    }
  }

  await namesBatch.commit();
};
