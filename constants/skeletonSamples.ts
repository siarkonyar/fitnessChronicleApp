import type { OfflineExercise } from "@/lib/offlineStorage";
import type { PlanSummary } from "@/lib/planSummary";
import type {
  ExerciseLogWithIdSchema,
  LabelWithIdSchema,
  ProgramWithIdSchema,
  UserProfileSchema,
} from "@/types/types";
import type { z } from "zod";

/*
 * Stand-in data for components drawn inside a loading SkeletonScope. Only its
 * size on screen matters: every word is painted over. Use it at render time
 * only. It must never reach the query cache, form state, or a mutation.
 */

const SAMPLE_DATE = "2026-01-01";

const SAMPLE_SETS = [
  { measure: "kg", setType: "normal", value: "60", reps: "9-10" },
  { measure: "kg", setType: "normal", value: "60", reps: "9-10" },
  { measure: "kg", setType: "normal", value: "60", reps: "9-10" },
] as const;

export const SAMPLE_EXERCISE_LOGS: z.infer<typeof ExerciseLogWithIdSchema>[] = [
  {
    id: "skeleton-1",
    date: SAMPLE_DATE,
    activity: "Barbell bench press",
    sets: [...SAMPLE_SETS],
  },
  {
    id: "skeleton-2",
    date: SAMPLE_DATE,
    activity: "Lat pulldown",
    sets: [...SAMPLE_SETS],
  },
];

export const SAMPLE_OFFLINE_EXERCISES: OfflineExercise[] =
  SAMPLE_EXERCISE_LOGS.map(({ id, date, activity }) => ({
    id,
    date,
    activity,
    sets: [...SAMPLE_SETS],
    timestamp: `${SAMPLE_DATE}T00:00:00.000Z`,
  }));

/** Rows of the exercise form, which keeps sets in its own shape. */
export const SAMPLE_FORM_SETS = SAMPLE_SETS.map(({ setType, value }, id) => ({
  id,
  setType,
  value,
  reps: "9-10",
}));

export const SAMPLE_LABELS: z.infer<typeof LabelWithIdSchema>[] = [
  { id: "skeleton-1", label: "A", description: "Push day" },
  { id: "skeleton-2", label: "B", description: "Pull day" },
  { id: "skeleton-3", label: "C", description: "Leg day" },
];

export const SAMPLE_PROGRAMS: z.infer<typeof ProgramWithIdSchema>[] = [
  "Upper lower",
  "Full body",
].map((name, index) => ({
  id: `skeleton-${index}`,
  name,
  days: [
    ...SAMPLE_LABELS.map((label) => ({
      isRestDay: false,
      label,
      exercises: [{ activity: "Barbell bench press", sets: [...SAMPLE_SETS] }],
    })),
    { isRestDay: true },
  ],
}));

export const SAMPLE_USER_PROFILE: z.infer<typeof UserProfileSchema> = {
  name: "First Last",
  birthday: "2000-01-01",
  gender: "female",
};

export const SAMPLE_PLAN_SUMMARY: PlanSummary = {
  tier: "free",
  title: "Free plan",
  percentUsed: 40,
  resetsOn: "14 Oct",
  activeUntil: null,
};

export const SAMPLE_USAGE_PERCENT = 40;
