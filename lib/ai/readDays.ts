import type { CoachStep } from "@/lib/ai/coachProgress";
import { daysBetween } from "@/lib/dateUtils";

/** Dates as YYYY-MM-DD, both included. */
export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface CalendarPage {
  /** YYYY-MM of its first day. */
  key: string;
  /** Whole weeks from Sunday. Null where the range has no day. */
  days: (string | null)[];
}

const DAYS_PER_WEEK = 7;
/** Up to six rows of days still fit on one page. */
const MAX_DAYS_ON_ONE_PAGE = 35;
/** Longer periods would read a lot of logs only to draw them. */
export const MAX_MONTHS_SHOWN = 3;
/** More ticks than this would be too thin to see. */
const MAX_DAY_TICKS = 45;

const toDate = (date: string) => new Date(`${date}T12:00:00`);
const toDateString = (date: Date) => date.toLocaleDateString("en-CA");

const addDays = (date: string, count: number): string => {
  const next = toDate(date);
  return toDateString(
    new Date(next.getFullYear(), next.getMonth(), next.getDate() + count, 12),
  );
};

export const datesOf = ({ startDate, endDate }: DateRange): string[] =>
  Array.from({ length: Math.max(0, daysBetween(startDate, endDate) + 1) }, (_, i) =>
    addDays(startDate, i),
  );

export const monthRange = (date: string): DateRange => {
  const day = toDate(date);
  const last = new Date(day.getFullYear(), day.getMonth() + 1, 0, 12);
  return { startDate: `${date.slice(0, 7)}-01`, endDate: toDateString(last) };
};

/** The months of a range, oldest first, such as "2026-12". */
export const monthsOf = ({ startDate, endDate }: DateRange): string[] => {
  const [year, month] = startDate.split("-").map(Number);
  const [endYear, endMonth] = endDate.split("-").map(Number);
  const count = (endYear - year) * 12 + endMonth - month + 1;

  return Array.from({ length: Math.max(0, count) }, (_, i) =>
    toDateString(new Date(year, month - 1 + i, 1, 12)).slice(0, 7),
  );
};

const toPage = (range: DateRange): CalendarPage => {
  const dates = datesOf(range);
  const before = toDate(range.startDate).getDay();
  const used = before + dates.length;
  const after = Math.ceil(used / DAYS_PER_WEEK) * DAYS_PER_WEEK - used;

  return {
    key: range.startDate.slice(0, 7),
    days: [
      ...Array<null>(before).fill(null),
      ...dates,
      ...Array<null>(after).fill(null),
    ],
  };
};

/** One page for about a month, otherwise a page for each of the last months. */
export const calendarPagesOf = (range: DateRange): CalendarPage[] => {
  if (daysBetween(range.startDate, range.endDate) < MAX_DAYS_ON_ONE_PAGE) {
    return [toPage(range)];
  }

  return monthsOf(range)
    .slice(-MAX_MONTHS_SHOWN)
    .map((month) => {
      const whole = monthRange(`${month}-01`);
      return toPage({
        startDate: whole.startDate < range.startDate ? range.startDate : whole.startDate,
        endDate: whole.endDate > range.endDate ? range.endDate : whole.endDate,
      });
    });
};

/**
 * Whether the user trained, for each day of the range, or each week of a longer
 * one. Null when the range is too long to have loaded its days.
 */
export const trainingTicks = (
  range: DateRange,
  trainedDates: ReadonlySet<string>,
): boolean[] | null => {
  if (monthsOf(range).length > MAX_MONTHS_SHOWN) return null;

  const days = datesOf(range).map((date) => trainedDates.has(date));
  if (days.length <= MAX_DAY_TICKS) return days;

  return Array.from({ length: Math.ceil(days.length / DAYS_PER_WEEK) }, (_, week) =>
    days
      .slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK)
      .some((isTrained) => isTrained),
  );
};

/** The dates the coach last read workouts for, if it did and sent them. */
export const readRangeOf = (steps: readonly CoachStep[]): DateRange | null => {
  const read = steps.findLast(
    ({ step, startDate, endDate }) =>
      step === "readingWorkouts" && startDate && endDate && startDate <= endDate,
  );
  return read?.startDate && read.endDate
    ? { startDate: read.startDate, endDate: read.endDate }
    : null;
};
