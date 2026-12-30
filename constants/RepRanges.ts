/**
 * The rep-range buckets the wheel picker offers when the user prefers ranges
 * over exact reps. This is a closed vocabulary, not a format: a value that is
 * not in this list has nothing for the picker to land on.
 *
 * Order matters — `toReps` (functions/src/ai/programDraft.ts) scans it top to
 * bottom and takes the first bucket that contains the number, which is how
 * overlaps like 10 ("9-10" vs "10-12") resolve. That copy is the one the coach
 * uses; keep the two lists identical or a proposed program lands on a bucket
 * the picker cannot show.
 */
export const REP_RANGE_OPTIONS = [
  "1",
  "2",
  "3-4",
  "5-6",
  "7-8",
  "9-10",
  "10-12",
  "12-15",
  "15-20",
  "20+",
] as const;

/**
 * The options for a wheel that must also show these reps, such as an exact 12
 * that was logged with Fixed Reps on. Each goes after the options that start
 * at or below it.
 */
export function repOptionsWith(reps: readonly string[]): readonly string[] {
  return reps.reduce<readonly string[]>((options, extra) => {
    if (extra === "" || options.includes(extra)) return options;
    const next = options.findIndex(
      (option) => parseInt(option, 10) > parseInt(extra, 10),
    );
    return next === -1
      ? [...options, extra]
      : [...options.slice(0, next), extra, ...options.slice(next)];
  }, REP_RANGE_OPTIONS);
}
