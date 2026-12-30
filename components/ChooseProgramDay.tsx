import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import { SAMPLE_PROGRAMS } from "@/constants/skeletonSamples";
import { useActiveProgramContext } from "@/context/ActiveProgramContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { programDayName } from "@/lib/programDays";
import React from "react";
import { View } from "react-native";
import Card from "./Card";
import ProgramCard from "./cards/ProgramCard";
import ExerciseCard from "./exercise/ExerciseCard";

/** The program the user follows. A tap on a day makes it today's. */
export default function ChooseProgramDay() {
  const theme = useColorScheme() ?? "light";
  const { mutedText, separator } = Colors[theme];
  const { isLoading, selectProgramDay, ...selection } =
    useActiveProgramContext();
  const program = isLoading ? SAMPLE_PROGRAMS[0] : selection.activeProgram;
  const programDay = isLoading ? 0 : selection.programDay;

  if (!program) return null;

  const currentDay =
    programDay !== undefined ? program.days[programDay] : undefined;
  const exercises = currentDay?.exercises ?? [];
  const today = new Date().toLocaleDateString("en-CA");

  const handleChooseDay = (index: number) => {
    if (index !== programDay) selectProgramDay(index);
  };

  return (
    <Card>
      <ThemedText type="label">program</ThemedText>
      <ThemedText type="subtitle" className="mb-4">
        Today&apos;s program
      </ThemedText>

      <ProgramCard
        program={program}
        isActive
        currentDay={programDay}
        onChooseDay={handleChooseDay}
      />

      {currentDay && programDay !== undefined && (
        <View className="mt-4">
          <View
            className="mb-4"
            style={{ height: 1, backgroundColor: separator }}
          />
          <ThemedText className="font-bold">
            {`Day ${programDay + 1} · ${programDayName(currentDay)}`}
          </ThemedText>

          {exercises.length > 0 && !currentDay.isRestDay && (
            <View className="mt-3">
              {exercises.map((exercise, index) => (
                <ExerciseCard
                  key={`${programDay}-${index}`}
                  exercise={{
                    ...exercise,
                    id: `program-${programDay}-${index}`,
                    date: today,
                  }}
                  copyable
                />
              ))}
            </View>
          )}
          {exercises.length === 0 && !currentDay.isRestDay && (
            <ThemedText className="mt-1" style={{ color: mutedText }}>
              No exercises in this day
            </ThemedText>
          )}
        </View>
      )}
    </Card>
  );
}
