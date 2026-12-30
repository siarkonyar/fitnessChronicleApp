import { MutationCache, onlineManager } from "@tanstack/react-query";

/** Thrown instead of starting a save while the phone has no connection. */
export class OfflineError extends Error {
  /** The code Firebase uses, so it reads as a connection problem everywhere. */
  readonly code = "unavailable";

  constructor() {
    super("There is no internet connection.");
    this.name = "OfflineError";
  }
}

/**
 * The `meta` of a mutation the app starts by itself. Nobody waits for it, so
 * it keeps TanStack Query's default: pause, then run once back online.
 */
export const WAITS_FOR_CONNECTION = { waitsForConnection: true } as const;

/**
 * Without a connection, TanStack Query pauses a mutation without an error, so
 * its button would stay on "Saving..." and nobody would hear why. This fails it
 * before anything is sent, which also means nothing is saved a second time
 * later. A mutation's own `onMutate` does not run in that case.
 */
export const createMutationCache = (): MutationCache =>
  new MutationCache({
    onMutate: (_variables, mutation) => {
      if (onlineManager.isOnline()) return;
      if (mutation.meta?.waitsForConnection === true) return;
      throw new OfflineError();
    },
  });
