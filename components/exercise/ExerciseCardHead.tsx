import { IconButton } from "@/components/ui/IconButton";
import { Feather } from "@/components/ui/Icons";
import { useIsSkeleton } from "@/components/ui/SkeletonScope";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";
import { Pressable, View } from "react-native";

export const COPY_LABEL = "Copy this exercise into Log Exercise";

/**
 * "Copy" at the right of the head. The card around it takes the press; only
 * when the card also has buttons of its own is this the button a screen reader
 * finds, since one button cannot hold others.
 */
function CopyMark({ onPress }: { onPress?: () => void }) {
  const theme = useColorScheme() ?? "light";
  const isSkeleton = useIsSkeleton();
  const muted = Colors[theme].mutedText;
  const layout = "min-h-[44px] flex-row items-center gap-[6px]";
  const content = (
    <>
      <Feather name="copy" size={16} color={muted} />
      <SkeletonText
        className="text-sm leading-[20px] font-medium"
        style={{ color: muted }}
      >
        Copy
      </SkeletonText>
    </>
  );

  // The card's hint says the same, so this is not read out.
  if (!onPress) {
    return (
      <View
        className={layout}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={COPY_LABEL}
      className={`${layout} active:opacity-70`}
      onPress={onPress}
      disabled={isSkeleton}
    >
      {content}
    </Pressable>
  );
}

export interface ExerciseCardHeadProps {
  title: string;
  copyable?: boolean;
  /** Makes "Copy" a button of its own. */
  onCopy?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

/** The name of an exercise and what can be done with it. */
export default function ExerciseCardHead({
  title,
  copyable,
  onCopy,
  onEdit,
  onDelete,
}: ExerciseCardHeadProps) {
  const theme = useColorScheme() ?? "light";

  return (
    <View className="min-h-[44px] flex-row items-center gap-[8px]">
      <SkeletonText
        className="flex-1 text-xl leading-[26px] font-bold tracking-[-0.4px]"
        style={{ color: Colors[theme].text }}
      >
        {title}
      </SkeletonText>
      {copyable && <CopyMark onPress={onCopy} />}
      {onEdit && (
        <IconButton icon="edit" onPress={onEdit} className="-mr-[8px]" />
      )}
      {onDelete && (
        <IconButton icon="delete" onPress={onDelete} className="-mr-[13px]" />
      )}
    </View>
  );
}
