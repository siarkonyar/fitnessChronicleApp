import Card from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import ProgramCard from "@/components/cards/ProgramCard";
import { Feather } from "@/components/ui/Icons";
import { SkeletonScope } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { SAMPLE_PROGRAMS } from "@/constants/skeletonSamples";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useServerErrorHandler } from "@/hooks/useServerErrorHandler";
import { programsQuery } from "@/lib/queries/program";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";
import { Button } from "../Button";

/** What an empty list says on a page. */
function NoPrograms() {
  const theme = useColorScheme() ?? "light";

  return (
    <ThemedView className="items-center py-8">
      <Feather name="calendar" size={32} color={Colors[theme].mutedText} />
      <ThemedText
        className="text-center text-base font-semibold mt-4"
        lightColor={Colors.light.mutedText}
        darkColor={Colors.dark.mutedText}
      >
        No programs yet
      </ThemedText>
      <ThemedText
        className="text-center mt-1"
        lightColor={Colors.light.mutedText}
        darkColor={Colors.dark.mutedText}
      >
        Create a program to start planning your training week.
      </ThemedText>
    </ThemedView>
  );
}

export interface ProgramListProps {
  /**
   * The program the user follows and the index of the day they are on. A sheet
   * is out of reach of ActiveProgramContext, so the list is told.
   */
  activeProgramId?: string;
  currentDay?: number;
  /** A tap on a program's head. Without it there is nothing to choose. */
  onChoose?: (programId: string) => void;
  /** Only the programs: no card, headings or button around them. */
  bare?: boolean;
  /** Shown when there are no programs, in place of the usual message. */
  emptyState?: React.ReactNode;
}

/** The user's programs. */
export default function ProgramList({
  activeProgramId,
  currentDay,
  onChoose,
  bare = false,
  emptyState = <NoPrograms />,
}: ProgramListProps) {
  const { handleQueryError } = useServerErrorHandler();
  const { data, isLoading, error } = useQuery(programsQuery());
  const programs = isLoading ? SAMPLE_PROGRAMS : data;

  useEffect(() => {
    if (error) handleQueryError(error);
  }, [error, handleQueryError]);

  const list =
    programs && programs.length > 0 ? (
      <View className="gap-[10px]">
        {programs.map((program) => (
          <ProgramCard
            key={program.id}
            program={program}
            isActive={program.id === activeProgramId}
            currentDay={currentDay}
            onChoose={onChoose}
          />
        ))}
      </View>
    ) : (
      emptyState
    );

  if (bare) {
    return <SkeletonScope loading={isLoading}>{list}</SkeletonScope>;
  }

  return (
    <SkeletonScope loading={isLoading}>
      <Card>
        <ThemedView className="mb-2">
          <ThemedText type="label">PROGRAMS</ThemedText>
          <ThemedText type="subtitle">Your Programs</ThemedText>
        </ThemedView>
        <View className="mb-3 py-3">{list}</View>
        <Button
          className="my-2"
          onPress={() => router.push("/(screens)/createProgram")}
        >
          Create Program
        </Button>
      </Card>
    </SkeletonScope>
  );
}
