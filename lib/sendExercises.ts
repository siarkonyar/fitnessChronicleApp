import {
  addExerciseLog,
  isSignedInAs,
  newExerciseLogId,
} from "@/lib/firebase/exercise";
import {
  dropPendingExercise,
  keepPendingExercise,
  loadPendingExercises,
  type PendingExercise,
} from "@/lib/pendingExercises";
import type { ExerciseLog } from "@/lib/exerciseForm";
import { onlineManager } from "@tanstack/react-query";

/** "pending": it is on the phone, and is sent once there is a connection. */
export type SubmitResult = "saved" | "pending";

type OnSent = (log: ExerciseLog) => void;

const CONNECTION_ERROR = /(^|\/)(unavailable|deadline-exceeded)$/;

const isConnectionError = (error: unknown): boolean => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_ERROR.test(code);
};

/** The ids on their way, which must not be sent by someone else as well. */
const onTheirWay = new Set<string>();

async function send(
  uid: string,
  { id, log, loggedAt }: PendingExercise,
  onSent: OnSent,
): Promise<void> {
  onTheirWay.add(id);
  try {
    await addExerciseLog(log, { id, loggedAt: new Date(loggedAt) });
    // Left behind, it is sent again under the same id, which changes nothing.
    await dropPendingExercise(uid, id).catch((error) => {
      console.warn("Could not clear an exercise that is saved online:", error);
    });
    onSent(log);
  } finally {
    onTheirWay.delete(id);
  }
}

/** How long to wait for an answer from Firestore. */
const MAX_WAIT_MS = 15_000;

/**
 * Waits for a save, but not for ever: Firestore does not answer without a
 * connection, also when the phone believes that it has one. The save goes on by
 * itself, and the exercise stays on the phone until it is done.
 */
async function waitFor(sending: Promise<void>): Promise<SubmitResult> {
  let stop = () => undefined as void;
  const givenUp = new Promise<"pending">((resolve) => {
    const timer = setTimeout(() => resolve("pending"), MAX_WAIT_MS);
    const unsubscribe = onlineManager.subscribe((isOnline) => {
      if (!isOnline) resolve("pending");
    });
    stop = () => {
      clearTimeout(timer);
      unsubscribe();
    };
  });
  try {
    return await Promise.race([sending.then(() => "saved" as const), givenUp]);
  } finally {
    stop();
  }
}

/**
 * Saves an exercise the user has just logged.
 *
 * It is kept on the phone first, so that closing the app at any moment does
 * not lose it. It rejects only when the exercise is neither saved nor kept, and
 * the user has to try again.
 */
export async function submitExercise(
  uid: string,
  log: ExerciseLog,
  onSent: OnSent,
): Promise<SubmitResult> {
  const entry: PendingExercise = {
    id: newExerciseLogId(),
    loggedAt: new Date().toISOString(),
    log,
  };
  await keepPendingExercise(uid, entry);
  // Another account may have signed in while the phone was storing it.
  if (!onlineManager.isOnline() || !isSignedInAs(uid)) return "pending";

  try {
    return await waitFor(send(uid, entry, onSent));
  } catch (error) {
    if (isConnectionError(error)) return "pending";
    await dropPendingExercise(uid, entry.id);
    throw error;
  }
}

/** Sends what is left on the phone from this account, the oldest first. */
export async function sendPendingExercises(
  uid: string,
  onSent: OnSent,
): Promise<void> {
  const entries = await loadPendingExercises(uid);
  for (const entry of entries) {
    if (!onlineManager.isOnline() || !isSignedInAs(uid)) return;
    if (onTheirWay.has(entry.id)) continue;
    try {
      await waitFor(send(uid, entry, onSent));
    } catch (error) {
      // It stays on the phone and in sight, and is tried again later.
      console.warn("Could not send an exercise kept on the phone:", error);
    }
  }
}
