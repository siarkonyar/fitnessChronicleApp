import ExerciseCard from "@/components/exercise/ExerciseCard";
import { Feather } from "@/components/ui/Icons";
import { useIsSkeleton } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { usePendingExercises } from "@/hooks/usePendingExercises";
import React from "react";
import { View } from "react-native";

/** The exercises of a day that are not saved online yet, and why. */
export default function PendingExercises({ date }: { date: string }) {
  const theme = useColorScheme() ?? "light";
  const isSkeleton = useIsSkeleton();
  const { mutedText } = Colors[theme];
  const entries = usePendingExercises().filter(({ log }) => log.date === date);

  if (isSkeleton || entries.length === 0) return null;

  return (
    <View>
      <View className="flex-row items-center gap-[8px] pb-[8px]">
        <Feather name="cloud-off" size={16} color={mutedText} />
        <SkeletonText
          className="flex-1 text-sm leading-[20px]"
          style={{ color: mutedText }}
        >
          Not saved online yet. Kept on this phone until you have a connection.
        </SkeletonText>
      </View>
      {entries.map(({ id, log }) => (
        <ExerciseCard key={id} exercise={{ id, ...log }} />
      ))}
    </View>
  );
}
