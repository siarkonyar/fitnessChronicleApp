import { CoachSteps } from "@/components/ai/CoachSteps";
import { ReadDaysStrip } from "@/components/ai/ReadDaysStrip";
import { ReportButton } from "@/components/ai/ReportButton";
import { ThemedText } from "@/components/ThemedText";
import { SlideOpen } from "@/components/ui/SlideOpen";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { usePacedSteps } from "@/hooks/usePacedSteps";
import { useTypewriter } from "@/hooks/useTypewriter";
import type { CoachStep } from "@/lib/ai/coachProgress";
import { readRangeOf } from "@/lib/ai/readDays";
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";

const BLINK_MS = 450;

/** Stands still while letters appear and blinks while it waits for more. */
function Caret({ isWaiting }: { isWaiting: boolean }) {
  const theme = useColorScheme() ?? "light";
  const [isOff, setIsOff] = useState(false);
  if (!isWaiting && isOff) setIsOff(false);

  useEffect(() => {
    if (!isWaiting) return;
    const timer = setInterval(() => setIsOff((off) => !off), BLINK_MS);
    return () => clearInterval(timer);
  }, [isWaiting]);

  const { highlight, transparent } = Colors[theme];
  return <Text style={{ color: isOff ? transparent : highlight }}>▍</Text>;
}

export interface CoachReplyProps {
  steps: readonly CoachStep[];
  /** All of the reply that has arrived. */
  text: string;
  /** The whole reply is there. */
  isFinished: boolean;
  precedingUserText?: string;
  /** Slides in below the reply once that is typed out, such as a program. */
  children?: React.ReactNode;
}

/**
 * The coach's side of a turn, from its first step to the finished reply. The
 * same component stays for all of it, so nothing on screen is replaced: the
 * steps slide shut where the reply is then typed out.
 */
export default function CoachReply({
  steps,
  text,
  isFinished,
  precedingUserText,
  children,
}: CoachReplyProps) {
  const { shownSteps, isCaughtUp } = usePacedSteps(steps, text !== "");
  const isWriting = text !== "" && isCaughtUp;
  const { typed, isTyping } = useTypewriter(isWriting ? text : "");
  const isDone = isFinished && isWriting && !isTyping;
  const range = readRangeOf(steps);

  return (
    <View className="mb-3">
      <SlideOpen open={!isWriting}>
        <CoachSteps steps={shownSteps} known={steps} />
      </SlideOpen>
      {isWriting && range && (
        <SlideOpen open appear>
          <View className="pb-[8px]">
            <ReadDaysStrip range={range} />
          </View>
        </SlideOpen>
      )}
      {isWriting && (
        <ThemedText
          className="text-[17px] leading-[25px]"
          // Not letter by letter.
          accessibilityLabel={isDone ? undefined : "The coach is writing"}
        >
          {typed}
          {!isDone && <Caret isWaiting={!isTyping} />}
        </ThemedText>
      )}
      {isDone && (
        <>
          <ReportButton text={text} precedingUserText={precedingUserText} />
          {children && (
            <SlideOpen open appear>
              <View className="pt-[12px]">{children}</View>
            </SlideOpen>
          )}
        </>
      )}
    </View>
  );
}
