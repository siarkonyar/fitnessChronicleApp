import Card from "@/components/Card";
import ProgramDetailsModal, {
  ProgramDetailsModalRef,
} from "@/components/modals/ProgramDetailsModal";
import { RoundedButton } from "@/components/RoundButton";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Feather } from "@/components/ui/Icons";
import IconBadge from "@/components/ui/IconBadge";
import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { ProgramWithIdSchema } from "@/types/types";
import { useBottomSheetModal } from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import React, { useRef } from "react";
import { TouchableOpacity } from "react-native";
import { z } from "zod";

type ProgramWithId = z.infer<typeof ProgramWithIdSchema>;

interface ProgramCardProps {
  program: ProgramWithId;
  onPress?: (programId: string) => void;
  onDelete?: (programId: string) => void;
  className?: string;
}

export default function ProgramCard({
  program,
  onPress,
  onDelete,
  className,
}: ProgramCardProps) {
  const theme = useColorScheme() ?? "light";
  const block = useSkeletonBlock();
  const { dismissAll } = useBottomSheetModal();

  const totalDays = program.days.length;
  const restDayCount = program.days.filter((day) => day.isRestDay).length;
  const exerciseCount = program.days.reduce(
    (sum, day) => sum + (day.exercises?.length ?? 0),
    0,
  );

  const subtitle =
    totalDays === 0
      ? "No days yet"
      : `${totalDays} day${totalDays !== 1 ? "s" : ""}${
          restDayCount > 0 ? ` · ${restDayCount} rest` : ""
        } · ${exerciseCount} exercise${exerciseCount !== 1 ? "s" : ""}`;

  const programDetailRef = useRef<ProgramDetailsModalRef>(null);

  return (
    <Card className={className}>
      <TouchableOpacity
        activeOpacity={onPress ? 0.7 : 1}
        onPress={() => onPress?.(program.id)}
        disabled={!onPress || block !== null}
      >
        <ThemedView className="flex-row items-center w-full">
          <ThemedView className="flex-row items-center flex-1 min-w-0">
            <IconBadge className="mr-4">
              <Feather
                name="calendar"
                size={22}
                color={Colors[theme].highlight}
              />
            </IconBadge>
            <ThemedView className="flex-col flex-1 min-w-0">
              <ThemedText className="text-base font-semibold" numberOfLines={1}>
                {program.name.toUpperCase()}
              </ThemedText>
              <ThemedText
                lightColor={Colors.light.mutedText}
                darkColor={Colors.dark.mutedText}
                style={{ fontSize: 13 }}
              >
                {subtitle}
              </ThemedText>
            </ThemedView>
          </ThemedView>
          <RoundedButton
            type="blue"
            icon="edit"
            onPress={() => {
              dismissAll();
              router.push({
                pathname: "/(screens)/editProgram",
                params: { program: JSON.stringify(program) },
              });
            }}
          />
          {onDelete && (
            <RoundedButton
              type="danger"
              icon="trash-2"
              onPress={() => onDelete(program.id)}
            />
          )}
        </ThemedView>

        {totalDays > 0 && (
          <TouchableOpacity
            activeOpacity={0.7}
            disabled={block !== null}
            onPress={() => programDetailRef.current?.present()}
            className="flex-row items-center mt-3 pt-3 border-t"
            style={{ borderTopColor: Colors[theme].separator }}
          >
            <ThemedView className="flex-row flex-wrap gap-2 flex-1 min-w-0">
              {program.days.map((day, index) =>
                day.isRestDay ? (
                  <ThemedView
                    key={index}
                    className="w-8 h-8 rounded-lg items-center justify-center"
                    style={[
                      {
                        backgroundColor: `${Colors[theme].secondary}18`,
                        borderWidth: 1,
                        borderColor: `${Colors[theme].secondary}30`,
                      },
                      block,
                    ]}
                  >
                    <Feather
                      name="moon"
                      size={13}
                      color={Colors[theme].secondary}
                    />
                  </ThemedView>
                ) : (
                  <ThemedView
                    key={index}
                    className="w-8 h-8 rounded-lg items-center justify-center"
                    style={[
                      {
                        backgroundColor: `${Colors[theme].highlight}18`,
                        borderWidth: 1,
                        borderColor: `${Colors[theme].highlight}30`,
                      },
                      block,
                    ]}
                  >
                    <ThemedText
                      className="font-bold text-xs"
                      lightColor={Colors.light.highlight}
                      darkColor={Colors.dark.highlight}
                    >
                      {day.label?.label ?? index + 1}
                    </ThemedText>
                  </ThemedView>
                ),
              )}
            </ThemedView>
            <Feather
              name="chevron-right"
              size={18}
              color={Colors[theme].mutedText}
              style={{ marginLeft: 8 }}
            />
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      <ProgramDetailsModal program={program} ref={programDetailRef} />
    </Card>
  );
}
