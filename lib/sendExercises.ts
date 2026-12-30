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
    await dropPendingExercise(uid, id);
    onSent(log);
  } finally {
    onTheirWay.delete(id);
  }
}

/** Settles when the connection is lost, and can be told to stop waiting. */
function connectionLoss(): { lost: Promise<void>; stop: () => void } {
  let stop: () => void = () => undefined;
  const lost = new Promise<void>((resolve) => {
    stop = onlineManager.subscribe((isOnline) => {
      if (!isOnline) resolve();
    });
  });
  return { lost, stop };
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
  if (!onlineManager.isOnline()) return "pending";

  const { lost, stop } = connectionLoss();
  try {
    // Firestore does not answer without a connection. It then goes on by
    // itself once there is one again.
    const sending = send(uid, entry, onSent).then(() => "saved" as const);
    return await Promise.race([sending, lost.then(() => "pending" as const)]);
  } catch (error) {
    if (isConnectionError(error)) return "pending";
    await dropPendingExercise(uid, entry.id);
    throw error;
  } finally {
    stop();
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
      await send(uid, entry, onSent);
    } catch (error) {
      // It stays on the phone and in sight, and is tried again later.
      console.warn("Could not send an exercise kept on the phone:", error);
    }
  }
}
