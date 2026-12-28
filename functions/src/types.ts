// Schemas for the coach request and response.
//
// `z` comes from "genkit", which is zod 3 — NOT the zod 4 at the top of
// functions/node_modules. Genkit flow schemas must be built with its own
// instance, and one zod on the server beats two.
import { z } from "genkit";
import { ProgramSchema } from "./data/schemas.js";

/**
 * The user's rep and unit preferences.
 *
 * These live in AsyncStorage on the device (getDefaultRepType and
 * getDefaultMeasurement, lib/offlineStorage.ts:195,213), so the server has no
 * way to read them — they must come in the request, exactly like `today`.
 * Only proposeProgram uses them.
 */
export const PrefsSchema = z.object({
  repType: z.enum(["fixed", "range"]),
  measure: z.enum(["kg", "lbs"]),
});

/**
 * How many past messages we keep.
 *
 * The client sends the history each call, so without a cap here a caller could
 * send ten thousand messages and bill us for the context. Applied server-side
 * precisely because the client's number cannot be trusted.
 */
export const MAX_HISTORY_MESSAGES = 20;

/** Longest single message we will accept, in characters. */
export const MAX_MESSAGE_CHARS = 2000;

/**
 * A date the user's device considers "today", as YYYY-MM-DD.
 *
 * The system instruction embeds this and tells the model to derive every date
 * range from it, so it has to be the *user's* today, not the server's. Cloud
 * Functions run in UTC; a user in Auckland at 09:00 Sunday would otherwise get
 * a coach that thinks it is Saturday, and every "last week" range would be off
 * by a day.
 *
 * Matches getTodayString() in lib/dateUtils.ts, which is
 * `new Date().toLocaleDateString("en-CA")` — device-local, YYYY-MM-DD.
 */
export const TodaySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "today must be YYYY-MM-DD")
  .refine(isCalendarDate, "today must be a real calendar date");

/** Date.parse normalizes February 30; the round trip rejects that rollover. */
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const milliseconds = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(milliseconds) &&
    new Date(milliseconds).toISOString().slice(0, 10) === value;
}

export const ChatRoleSchema = z.enum(["user", "model"]);

/** Mirrors ChatMessageSchema in types/types.ts, minus fields the server ignores. */
export const HistoryMessageSchema = z.object({
  role: ChatRoleSchema,
  text: z.string(),
});

/**
 * A client-created ID for one in-memory coach conversation. Restricted to the
 * characters AI Observability accepts for `$ai_session_id`.
 */
export const ConversationIdSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_~.@()!':|.-]+$/, "invalid conversation id");

export const CoachRequestSchema = z.object({
  message: z.string().min(1).max(MAX_MESSAGE_CHARS),
  history: z.array(HistoryMessageSchema).default([]),
  today: TodaySchema,
  prefs: PrefsSchema,
  // Optional while older installed app builds are still calling this endpoint.
  conversationId: ConversationIdSchema.optional(),
  // The server also checks the stored choice before it sends analytics.
  analyticsConsent: z.boolean().optional(),
});

export const CoachResultSchema = z.object({
  reply: z.string(),
  /**
   * Set when the coach called proposeProgram with usable arguments. The app
   * shows it for the user to accept; nothing is saved server-side.
   */
  program: ProgramSchema.optional(),
  /**
   * Internal only. The callable strips this before replying — the plan sends
   * the app a percentage and nothing else, never token counts and never money.
   */
  totalTokens: z.number(),
  /**
   * The same spend, split by what it was spent on. Metering still uses
   * totalTokens; this exists to answer WHY a turn cost what it did, which one
   * number cannot. Thinking dominated every measurement taken so far, and a
   * total alone would never have shown that.
   *
   * Defaulted rather than required: response.usage is optional in the SDK, and
   * a turn that reports no breakdown is still a turn worth recording.
   */
  inputTokens: z.number().default(0),
  outputTokens: z.number().default(0),
  thoughtsTokens: z.number().default(0),
  /**
   * Names of every tool the model invoked, in call order, with repeats.
   *
   * Nothing else on the server sees this — tool calls happen inside Genkit's
   * loop and never reach the callable. Order and repetition are kept because
   * the interesting failure is a model calling getWorkoutLogs four times in one
   * turn, which a de-duplicated set would hide.
   */
  toolCalls: z.array(z.string()).default([]),
  /** Wall-clock time inside ai.generate, in milliseconds. */
  latencyMs: z.number().default(0),
  /** True when the model produced no text and a canned reply was substituted. */
  usedFallbackReply: z.boolean().default(false),
});

/**
 * What the app receives while a turn is still running.
 *
 * A status also means that any text before it was a preamble, not the answer.
 * The callable's final result stays authoritative over everything sent here.
 */
export const CoachChunkSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("status"),
    step: z.enum([
      "thinking",
      "readingWorkouts",
      "readingLabels",
      "readingPrograms",
      "buildingProgram",
    ]),
    /** Only with readingWorkouts, and only as a pair. */
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  }),
  z.object({ type: z.literal("text"), text: z.string().min(1) }),
]);

export type CoachChunk = z.infer<typeof CoachChunkSchema>;
export type CoachRequest = z.infer<typeof CoachRequestSchema>;
export type CoachResult = z.infer<typeof CoachResultSchema>;

/** How far the client's "today" may sit from the server's UTC date, in days. */
const MAX_TODAY_DRIFT_DAYS = 1;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * True when `today` is close enough to the server's date to be a real timezone
 * difference rather than a nonsense value.
 *
 * Real offsets span UTC-12 to UTC+14, so a legitimate device is never more than
 * one calendar day from UTC either way. This does not need to be airtight: the
 * tools only ever read the caller's own data, so a bad date can only make
 * someone misread their own logs.
 */
export const isPlausibleToday = (
  today: string,
  now: Date = new Date()
): boolean => {
  if (!isCalendarDate(today)) return false;
  const claimed = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(claimed)) return false;

  const serverMidnight = Date.parse(
    `${now.toISOString().slice(0, 10)}T00:00:00Z`
  );

  return Math.abs(claimed - serverMidnight) <= MAX_TODAY_DRIFT_DAYS * MS_PER_DAY;
};
