import AsyncStorage from "@react-native-async-storage/async-storage";
import { ExerciseLogSchema } from "@/types/types";
import { z } from "zod";

/*
 * Exercises the user has logged that are not known to be saved online. They
 * are kept on the phone, apart from the query cache, which is thrown away
 * after a day and with every update of the app.
 */

const PendingExerciseSchema = z.object({
  /** The id its log gets online, so sending it twice still saves it once. */
  id: z.string().min(1),
  loggedAt: z.string(),
  log: ExerciseLogSchema,
});

export type PendingExercise = z.infer<typeof PendingExerciseSchema>;

const KEY_PREFIX = "HERCULE_PENDING_EXERCISES:";
const NONE: readonly PendingExercise[] = [];

/** Whether this storage key holds logs that must survive signing out. */
export const isPendingExercisesKey = (key: string): boolean =>
  key.startsWith(KEY_PREFIX);

/**
 * Empties the phone's storage for a deleted account. What other accounts have
 * logged and not sent yet stays.
 */
export const clearStorageOfDeletedAccount = async (
  uid: string | undefined,
): Promise<void> => {
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(
    keys.filter(
      (key) => !isPendingExercisesKey(key) || key === KEY_PREFIX + uid,
    ),
  );
};

/** What is on the phone, by account, once it has been read. */
let known: Readonly<Record<string, readonly PendingExercise[]>> = {};
const listeners = new Set<() => void>();
/** Changes run one after another, so none is written over by another. */
let queue: Promise<unknown> = Promise.resolve();

const publish = (uid: string, entries: readonly PendingExercise[]) => {
  known = { ...known, [uid]: entries };
  listeners.forEach((listener) => listener());
};

/** Leaves out what cannot be read, so that it does not block the others. */
const parse = (stored: string | null): readonly PendingExercise[] => {
  if (!stored) return NONE;
  try {
    const entries: unknown = JSON.parse(stored);
    if (!Array.isArray(entries)) return NONE;
    return entries.flatMap((entry) => {
      const result = PendingExerciseSchema.safeParse(entry);
      return result.success ? [result.data] : [];
    });
  } catch (error) {
    console.error("Could not read the exercises kept on the phone:", error);
    return NONE;
  }
};

const inTurn = <Result>(task: () => Promise<Result>): Promise<Result> => {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
};

const change = (
  uid: string,
  update: (entries: readonly PendingExercise[]) => readonly PendingExercise[],
): Promise<void> =>
  inTurn(async () => {
    const key = KEY_PREFIX + uid;
    const next = update(parse(await AsyncStorage.getItem(key)));
    if (next.length > 0) await AsyncStorage.setItem(key, JSON.stringify(next));
    else await AsyncStorage.removeItem(key);
    publish(uid, next);
  });

/** Reads this account's exercises from the phone. */
export const loadPendingExercises = (
  uid: string,
): Promise<readonly PendingExercise[]> =>
  inTurn(async () => {
    const entries = parse(await AsyncStorage.getItem(KEY_PREFIX + uid));
    publish(uid, entries);
    return entries;
  });

/** Rejects when the phone could not keep it. */
export const keepPendingExercise = (
  uid: string,
  entry: PendingExercise,
): Promise<void> => change(uid, (entries) => [...entries, entry]);

export const dropPendingExercise = (uid: string, id: string): Promise<void> =>
  change(uid, (entries) => entries.filter((entry) => entry.id !== id));

/** What is known so far. The same array until it changes. */
export const pendingExercisesOf = (
  uid: string | undefined,
): readonly PendingExercise[] => (uid && known[uid]) || NONE;

export const onPendingExercisesChange = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
