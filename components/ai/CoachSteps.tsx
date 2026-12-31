import { BuildScene } from "@/components/ai/scenes/BuildScene";
import { CalendarScene } from "@/components/ai/scenes/CalendarScene";
import { ProgramsScene } from "@/components/ai/scenes/ProgramsScene";
import { ThemedText } from "@/components/ThemedText";
import { Feather } from "@/components/ui/Icons";
import { SlideOpen } from "@/components/ui/SlideOpen";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { toStepRows, type CoachStep, type StepRow } from "@/lib/ai/coachProgress";
import { monthRange, readRangeOf } from "@/lib/ai/readDays";
import { getTodayString } from "@/lib/dateUtils";
import React, { useEffect } from "react";
import { AccessibilityInfo, ActivityIndicator, Platform, View } from "react-native";

/** Shown until the server reports its first step. */
const SENDING_LABEL = "Sending your message";

type Line = Pick<StepRow, "label" | "isRunning">;

function StepLine({ label, isRunning }: Line) {
  const theme = useColorScheme() ?? "light";

  return (
    <View className="flex-row items-center">
      <View className="w-5 items-center">
        {isRunning ? (
          <ActivityIndicator size="small" color={Colors[theme].highlight} />
        ) : (
          <Feather name="check" size={14} color={Colors[theme].mutedText} />
        )}
      </View>
      <ThemedText
        className="ml-2 shrink text-sm"
        style={isRunning ? undefined : { color: Colors[theme].mutedText }}
      >
        {label}
      </ThemedText>
    </View>
  );
}

/** Workouts and labels share the calendar, so the labels land on what was read. */
type SceneName = "calendar" | "programs" | "build";

const SCENES: Record<CoachStep["step"], SceneName | null> = {
  thinking: null,
  readingWorkouts: "calendar",
  readingLabels: "calendar",
  readingPrograms: "programs",
  buildingProgram: "build",
};

/** What the coach is doing, drawn with the user's own days and programs. */
function StepScene({ steps }: { steps: readonly CoachStep[] }) {
  const latest = steps.at(-1)?.step ?? "thinking";
  const scene = SCENES[latest];
  // Not only while it is the latest step, so they stay as the calendar closes.
  const hasSymbols = steps.some(({ step }) => step === "readingLabels");
  const range = readRangeOf(steps) ?? monthRange(getTodayString());

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <SlideOpen open={scene === "calendar"} appear>
        <View className="pb-3">
          <CalendarScene range={range} hasSymbols={hasSymbols} />
        </View>
      </SlideOpen>
      <SlideOpen open={scene === "programs"} appear>
        <View className="pb-3">
          <ProgramsScene />
        </View>
      </SlideOpen>
      <SlideOpen open={scene === "build"} appear>
        <View className="pb-3">
          <BuildScene />
        </View>
      </SlideOpen>
    </View>
  );
}

/**
 * The steps of the coach: a spinner beside the running ones, a small tick beside
 * the finished ones, and below them the animation of the tool it uses. `known`
 * is all the server has reported, which can be ahead of the steps shown.
 */
export function CoachSteps({
  steps,
  known,
}: {
  steps: readonly CoachStep[];
  known: readonly CoachStep[];
}) {
  const theme = useColorScheme() ?? "light";
  const rows = toStepRows(steps, getTodayString(), known);
  // The card that is being built says so itself.
  const listed: Line[] =
    steps.length === 0
      ? [{ label: SENDING_LABEL, isRunning: true }]
      : rows.filter(({ step, isRunning }) => !(step === "buildingProgram" && isRunning));
  const running = (steps.length === 0 ? listed : rows)
    .filter(({ isRunning }) => isRunning)
    .map(({ label }) => label)
    .join(", ");

  // Android announces the live region below by itself; iOS has no such thing.
  useEffect(() => {
    if (Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(running);
    }
  }, [running]);

  return (
    <>
      <View
        className="mb-3 max-w-[85%] self-start rounded-3xl border px-4 py-2"
        style={{
          backgroundColor: Colors[theme].cardBackground,
          borderColor: Colors[theme].cardBorderColor,
        }}
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={running}
      >
        {listed.map((row, index) => (
          <StepLine key={index} {...row} />
        ))}
      </View>
      <StepScene steps={steps} />
    </>
  );
}
