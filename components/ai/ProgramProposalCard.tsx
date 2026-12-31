import { Button } from "@/components/Button";
import { ProgramDayTiles } from "@/components/cards/ProgramDayTiles";
import ProgramDetailsModal from "@/components/modals/ProgramDetailsModal";
import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { describeProgramDay } from "@/lib/programDays";
import { ProgramSchema } from "@/types/types";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import React, { useRef } from "react";
import { Pressable, View } from "react-native";
import { z } from "zod";

type Program = z.infer<typeof ProgramSchema>;

interface ProgramProposalCardProps {
  program: Program;
  onAccept: () => void;
  onRegenerate: () => void;
  isDisabled?: boolean;
  isAccepted: boolean;
}

/** Both buttons in the row are as high as a primary one. */
const BUTTON_STYLE = { minHeight: 52, borderRadius: 26 };

/**
 * A program the coach suggests, drawn like a program card. A tap on its days
 * opens the program sheet, so the buttons stay in view here.
 */
export default function ProgramProposalCard({
  program,
  onAccept,
  onRegenerate,
  isDisabled,
  isAccepted,
}: ProgramProposalCardProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];
  const detailsRef = useRef<BottomSheetModal>(null);

  return (
    <View
      testID="program-proposal"
      className="px-[2px] pb-[2px] rounded-[28px]"
      style={{ backgroundColor: palette.highlight }}
    >
      <ThemedText
        accessibilityRole="header"
        className="px-[16px] py-[14px] text-[22px] leading-[28px] font-bold tracking-[-0.66px]"
        style={{ color: Colors.light.cardBackground }}
      >
        {program.name}
      </ThemedText>
      <View
        className="gap-[14px] px-[12px] py-[14px] rounded-[26px]"
        style={{ backgroundColor: palette.cardBackground }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${program.name} details`}
          accessibilityValue={{
            text: program.days
              .map((day, index) => describeProgramDay(day, index, false))
              .join(". "),
          }}
          onPress={() => detailsRef.current?.present()}
          className="active:opacity-70"
        >
          <ProgramDayTiles days={program.days} />
        </Pressable>
        <View className="flex-row gap-[8px]">
          {!isAccepted && (
            <View className="flex-1">
              <Button
                onPress={onRegenerate}
                disabled={isDisabled}
                style={BUTTON_STYLE}
              >
                Regenerate
              </Button>
            </View>
          )}
          <View className="flex-1">
            <Button
              type="primary"
              onPress={onAccept}
              disabled={isDisabled}
              style={BUTTON_STYLE}
              textStyle={isAccepted ? { color: palette.success } : undefined}
            >
              {isAccepted ? "Saved" : "Accept"}
            </Button>
          </View>
        </View>
      </View>
      <ProgramDetailsModal ref={detailsRef} program={program} />
    </View>
  );
}
