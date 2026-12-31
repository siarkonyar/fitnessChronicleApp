import ChatBubble from "@/components/ai/ChatBubble";
import CoachReply from "@/components/ai/CoachReply";
import ProgramProposalCard from "@/components/ai/ProgramProposalCard";
import { Button } from "@/components/Button";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  applyCoachChunk,
  EMPTY_PROGRESS,
  type CoachChunk,
  type CoachProgress,
} from "@/lib/ai/coachProgress";
import type { DateRange } from "@/lib/ai/readDays";
import { getTodayString } from "@/lib/dateUtils";
import type { ProgramSchema } from "@/types/types";
import React, { useEffect, useRef, useState } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import type { z } from "zod";

type Program = z.infer<typeof ProgramSchema>;

/** A made-up turn: what the server would send, and when after the send. */
interface Script {
  title: string;
  question: string;
  chunks: readonly (readonly [ms: number, chunk: CoachChunk])[];
  finishMs: number;
  program?: Program;
}

const status = (step: Extract<CoachChunk, { type: "status" }>["step"]) =>
  ({ type: "status", step }) as const;

/** Splits a reply into uneven pieces, as the model sends them. */
const stream = (startMs: number, reply: string) =>
  (reply.match(/[\s\S]{1,46}/g) ?? []).map(
    (text, index) => [startMs + index * 420, { type: "text", text }] as const,
  );

const REPLY =
  "You trained most often on push days this year, and your bench press went up for sets of eight.\n\nYour legs are behind. Move leg day to Monday, so that it is not skipped at the end of the week.";
const OFFER = "Here is a plan built around the lifts you already log.";

const YEAR_REPLY =
  "You kept a steady rhythm this year, and most of your days follow push, pull and legs.\n\nYour push days grew the most, while your legs stood still. This plan trains them twice a week, with a rest day in between.";

const thisYear = (today: string): DateRange => ({
  startDate: `${today.slice(0, 4)}-01-01`,
  endDate: today,
});

/** From the first of this month a year ago. */
const lastYear = (today: string): DateRange => ({
  startDate: `${Number(today.slice(0, 4)) - 1}${today.slice(4, 8)}01`,
  endDate: today,
});

const lift = (activity: string) => ({
  activity,
  sets: Array.from({ length: 3 }, () => ({
    measure: "kg" as const,
    setType: "normal" as const,
    reps: "8",
  })),
});
const workout = (label: string, description: string, ...lifts: string[]) => ({
  isRestDay: false,
  label: { label, description },
  exercises: lifts.map(lift),
});

const PROGRAM: Program = {
  name: "4-Day Upper / Lower",
  days: [
    workout("💪", "Upper A", "bench press", "barbell row"),
    workout("🦵", "Lower A", "squat", "leg curl"),
    { isRestDay: true },
    workout("💪", "Upper B", "overhead press", "pull up"),
    workout("🦵", "Lower B", "deadlift", "leg press"),
  ],
};

const scripts = (today: string): readonly Script[] => [
  // The first one plays as soon as the screen opens. It uses every tool, and
  // gives each the time to show all of its animation.
  {
    title: "Demo",
    question: "Go through my whole year and build me a better program",
    chunks: [
      [400, status("thinking")],
      [1600, { ...status("readingWorkouts"), ...lastYear(today) }],
      [6400, status("thinking")],
      [6400, status("readingLabels")],
      [8600, status("thinking")],
      [8600, status("readingPrograms")],
      [11900, status("thinking")],
      [13000, status("buildingProgram")],
      [16500, status("thinking")],
      ...stream(17500, YEAR_REPLY),
    ],
    finishMs: 19800,
    program: PROGRAM,
  },
  {
    title: "Question",
    question: "How did my training go this year?",
    chunks: [
      [500, status("thinking")],
      [1800, { ...status("readingWorkouts"), ...thisYear(today) }],
      // Long enough to leaf through to the latest month.
      [6600, status("thinking")],
      [6600, status("readingLabels")],
      [6700, status("readingPrograms")],
      [6900, status("thinking")],
      ...stream(11200, REPLY),
    ],
    finishMs: 13500,
  },
  {
    title: "Program",
    question: "Build me a 4-day workout program",
    chunks: [
      [500, status("thinking")],
      [2000, status("buildingProgram")],
      [2100, status("thinking")],
      ...stream(5200, OFFER),
    ],
    finishMs: 6200,
    program: PROGRAM,
  },
];

function Turn({ script }: { script: Script }) {
  const [progress, setProgress] = useState<CoachProgress>(EMPTY_PROGRESS);
  const [isFinished, setIsFinished] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);

  useEffect(() => {
    const timers = script.chunks.map(([ms, chunk]) =>
      setTimeout(() => setProgress((current) => applyCoachChunk(current, chunk)), ms),
    );
    const finish = setTimeout(() => setIsFinished(true), script.finishMs);
    return () => [...timers, finish].forEach(clearTimeout);
  }, [script]);

  return (
    <>
      <ChatBubble text={script.question} />
      <CoachReply steps={progress.steps} text={progress.text} isFinished={isFinished}>
        {script.program && (
          <ProgramProposalCard
            program={script.program}
            onAccept={() => setIsAccepted(true)}
            onRegenerate={() => undefined}
            isDisabled={isAccepted}
            isAccepted={isAccepted}
          />
        )}
      </CoachReply>
    </>
  );
}

/** Plays the coach's animations with a made-up reply. No AI, nothing is saved. */
export default function CoachPreview() {
  const theme = useColorScheme() ?? "light";
  const [all] = useState(() => scripts(getTodayString()));
  const [run, setRun] = useState({ script: all[0], count: 0 });
  const scrollRef = useRef<ScrollViewInstance>(null);

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: Colors[theme].background }}
    >
      <ScrollView
        ref={scrollRef}
        className="flex-1 px-4"
        contentContainerClassName="py-5"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd()}
      >
        <Turn key={run.count} script={run.script} />
      </ScrollView>
      <View className="flex-row gap-[8px] px-4 pb-10 pt-3">
        {all.map((script) => (
          <View key={script.title} className="flex-1">
            <Button
              onPress={() => setRun(({ count }) => ({ script, count: count + 1 }))}
            >
              {script.title}
            </Button>
          </View>
        ))}
      </View>
    </View>
  );
}
