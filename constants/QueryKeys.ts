export const queryKeys = {
  // Exercise Logs
  exerciseLogs: {
    all: ["exerciseLogs"] as const,
    byDate: (date: string) => [...queryKeys.exerciseLogs.all, date] as const,
    byMonth: (month: string) => [...queryKeys.exerciseLogs.all, month] as const,
    byId: (id: string) => [...queryKeys.exerciseLogs.all, id] as const,
  },

  // Latest Exercises
  latestExercises: {
    all: ["latestExercises"] as const,
    // "pages" keeps these apart from the plain lists that older versions left
    // in the persisted cache under the name alone.
    byName: (name: string) =>
      [...queryKeys.latestExercises.all, "pages", name] as const,
  },

  // Labels
  labels: {
    all: ["labels"] as const,
    byId: (id: string) => [...queryKeys.labels.all, id] as const,
    /** The last session of a label, by the label's id. */
    prevExercises: ["labels", "prevExercises"] as const,
  },

  // Label Assignments
  labelAssignments: {
    all: ["labelAssignments"] as const,
    byMonth: (month: string) =>
      [...queryKeys.labelAssignments.all, month] as const,
    byDate: (date: string) =>
      [...queryKeys.labelAssignments.all, date] as const,
  },

  // Exercise Names
  exerciseNames: {
    all: ["exerciseNames"] as const,
  },

  // Programs
  programs: {
    all: ["programs"] as const,
    byId: (id: string) => [...queryKeys.programs.all, id] as const,
  },

  //streak
  streak: {
    all: ["streakWeeks"] as const,
  },

  userSettings: {
    all: ["userSettings"] as const,
  },

  weightLogs: {
    all: ["weightLogs"] as const,
    todayStatus: (today: string) => [today] as const,
  },

  aiUsage: {
    all: ["aiUsage"] as const,
  },
} as const;
