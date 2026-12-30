import UsageBar from "@/components/ai/UsageBar";
import BetaBadge from "@/components/ui/BetaBadge";
import { GlassTitle, TITLE_HEIGHT } from "@/components/ui/GlassHeader";
import { Feather } from "@/components/ui/Icons";
import { Colors } from "@/constants/Colors";
import { useChatContext } from "@/context/ChatContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { Pressable, View } from "react-native";

/** The same as the title row's `min-h-[36px]`. */
const TITLE_ROW_HEIGHT = 36;
/** The usage bar's `pt-[8px]` and its `leading-[16px]`. */
const USAGE_PADDING = 8;
const USAGE_LINE_HEIGHT = 16;

/** The height of the coach's header rows, for useGlassHeader. */
export const coachHeaderRows = (fontScale: number, hasUsage: boolean) =>
  Math.max(TITLE_ROW_HEIGHT, TITLE_HEIGHT * fontScale) +
  (hasUsage ? USAGE_PADDING + USAGE_LINE_HEIGHT * fontScale : 0);

function ClearChatButton() {
  const theme = useColorScheme() ?? "light";
  const { clearChat, isSending } = useChatContext();

  return (
    <Pressable
      onPress={clearChat}
      // A reply in progress would land in the chat that was just cleared.
      disabled={isSending}
      // Taller than the row it is in, and its icon ends near the page's edge.
      className={`h-[44px] w-[44px] my-[-4px] mr-[-10px] items-center justify-center active:opacity-70 ${isSending ? "opacity-40" : ""}`}
      accessibilityRole="button"
      accessibilityLabel="Clear chat"
      accessibilityState={{ disabled: isSending }}
    >
      <Feather name="refresh-cw" size={20} color={Colors[theme].highlight} />
    </Pressable>
  );
}

/** The rows of the coach's glass header: its title, and the usage bar. */
export default function CoachHeader() {
  const { percentUsed, isUsageLoading } = useChatContext();

  return (
    <>
      <View className="min-h-[36px] flex-row items-center justify-between gap-[12px]">
        <View className="shrink flex-row items-center">
          <GlassTitle hasLogo accessibilityLabel="Hercule AI">
            ercule AI
          </GlassTitle>
          <BetaBadge className="ml-[7px]" />
        </View>
        <ClearChatButton />
      </View>
      <UsageBar percentUsed={percentUsed} isLoading={isUsageLoading} />
    </>
  );
}
