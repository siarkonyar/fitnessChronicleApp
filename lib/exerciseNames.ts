import { toTitleCase } from "@/lib/utils";

/** The name of an exercise as it is saved and compared. */
export const toStoredName = (title: string): string =>
  title.trim().toLowerCase();

/** Whether two names mean the same exercise, whatever their capital letters. */
export const isSameExerciseName = (a: string, b: string): boolean =>
  toStoredName(a) === toStoredName(b);

/**
 * Every form in which logs of this exercise may be stored: those among the
 * remembered names, and the usual ones, as a remembered name can be deleted
 * while its logs are kept.
 */
export function nameForms(
  name: string,
  rememberedNames: readonly string[],
): string[] {
  const stored = toStoredName(name);
  return [
    ...new Set([
      stored,
      toTitleCase(stored),
      stored.charAt(0).toUpperCase() + stored.slice(1),
      stored.toUpperCase(),
      ...rememberedNames.filter((other) => isSameExerciseName(other, name)),
    ]),
  ];
}
