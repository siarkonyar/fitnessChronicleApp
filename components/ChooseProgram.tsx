import { TintedButton } from "@/components/TintedButton";
import { AddRow } from "@/components/ui/AddRow";
import IconBadge from "@/components/ui/IconBadge";
import { Feather } from "@/components/ui/Icons";
import { OrangeSheet } from "@/components/ui/OrangeSheet";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useActiveProgramContext } from "@/context/ActiveProgramContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { programsQuery } from "@/lib/queries/program";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React, { useRef } from "react";
import { Pressable, View } from "react-native";
import { Button } from "./Button";
import ProgramList from "./lists/ProgramList";

/** Brings the button, which is drawn about 33 high, to a 44 point touch area. */
const HIT_SLOP = { top: 6, bottom: 6 };

/**
 * The app's tinted icon badge. Its tint is see-through, so on the orange head
 * it gets the sheet colour it is made for underneath, with the same corners.
 */
function CalendarBadge() {
  const theme = useColorScheme() ?? "light";
  const { elevation, highlight } = Colors[theme];

  return (
    <View className="rounded-2xl" style={{ backgroundColor: elevation }}>
      <IconBadge>
        <Feather name="calendar" size={24} color={highlight} />
      </IconBadge>
    </View>
  );
}

/** Red on a red tint, over the same layers as before: sheet, then orange. */
function UnselectPill({ onPress }: { onPress: () => void }) {
  const theme = useColorScheme() ?? "light";
  const { danger, elevation, highlight } = Colors[theme];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Unselect"
      onPress={onPress}
      className="h-[44px] justify-center active:opacity-70"
    >
      <View
        className="rounded-[18px] overflow-hidden"
        style={{ backgroundColor: elevation }}
      >
        <View style={{ backgroundColor: `${highlight}18` }}>
          <View
            className="h-[36px] px-[12px] flex-row items-center gap-[4px]"
            style={{ backgroundColor: `${danger}1A` }}
          >
            <Feather name="x" size={14} color={danger} />
            <SkeletonText
              className="text-sm leading-[20px] font-semibold"
              style={{ color: danger }}
            >
              Unselect
            </SkeletonText>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function FirstProgram({ onCreate }: { onCreate: () => void }) {
  const theme = useColorScheme() ?? "light";
  const { mutedText, text } = Colors[theme];

  return (
    <View className="px-[8px] pt-[20px]">
      <SkeletonText
        className="text-2xl leading-[30px] font-bold tracking-[-0.72px]"
        style={{ color: text }}
      >
        No programs yet
      </SkeletonText>
      <SkeletonText
        className="mt-[6px] mb-[24px] text-base"
        style={{ color: mutedText }}
      >
        Create a program to plan your training week.
      </SkeletonText>
      <Button type="primary" accessibilityRole="button" onPress={onCreate}>
        Create program
      </Button>
    </View>
  );
}

/** Names the program the user follows, and opens the sheet to change it. */
export default function ChooseProgram() {
  const { activeProgram, programDay, selectProgram, removeProgramSelection } =
    useActiveProgramContext();
  // Only follows the cache: the list loads the programs once the sheet opens.
  const { data: programs } = useQuery({ ...programsQuery(), enabled: false });
  const sheetRef = useRef<BottomSheetModal>(null);
  const closeSheet = () => sheetRef.current?.dismiss();

  const handleChoose = (programId: string) => {
    // Selecting it again would start it over on its first day.
    if (programId === activeProgram?.id) {
      closeSheet();
      return;
    }
    selectProgram(programId, { onSuccess: closeSheet });
  };

  const handleUnselect = () =>
    removeProgramSelection(undefined, { onSuccess: closeSheet });

  const handleCreate = () => {
    closeSheet();
    router.push("/(screens)/createProgram");
  };

  return (
    <>
      <TintedButton
        fixedWidth
        accessibilityRole="button"
        hitSlop={HIT_SLOP}
        onPress={() => sheetRef.current?.present()}
      >
        {activeProgram?.name.toUpperCase() ?? "Choose Program"}
      </TintedButton>

      <OrangeSheet
        ref={sheetRef}
        title="Choose program"
        icon={<CalendarBadge />}
        headRight={
          activeProgram ? <UnselectPill onPress={handleUnselect} /> : null
        }
        footer={
          programs && programs.length > 0 ? (
            <AddRow label="Create program" isInset onPress={handleCreate} />
          ) : null
        }
      >
        <View className="pb-[8px]">
          <ProgramList
            bare
            activeProgramId={activeProgram?.id}
            currentDay={programDay}
            onChoose={handleChoose}
            emptyState={<FirstProgram onCreate={handleCreate} />}
          />
        </View>
      </OrangeSheet>
    </>
  );
}
