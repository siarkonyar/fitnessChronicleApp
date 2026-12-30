import { LabelFace } from "@/components/cards/LabelFace";
import { IconButton } from "@/components/ui/IconButton";
import { Feather } from "@/components/ui/Icons";
import { useRowSurface } from "@/components/ui/rowSurface";
import { useIsSkeleton } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import type { SavedLabel } from "@/hooks/useLabelRows";
import React from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

const FACE_CLASS_NAME =
  "flex-1 min-h-[64px] flex-row items-center py-[10px] pl-[10px]";

export interface LabelCardProps {
  label: SavedLabel;
  isChosen?: boolean;
  /** The choice is being saved: no taps, and a spinner on the chosen row. */
  isSaving?: boolean;
  /** No taps, because an editor of the list is being saved. */
  disabled?: boolean;
  /** Sits on a card instead of the page or a sheet. */
  onCard?: boolean;
  /** Chooses the label. Without it the row is not a button. */
  onPress?: () => void;
  onEdit: () => void;
}

function ChosenMark({ isSaving }: { isSaving: boolean }) {
  const theme = useColorScheme() ?? "light";
  const { highlight } = Colors[theme];

  return (
    <View className="w-[32px] items-center">
      {isSaving ? (
        <ActivityIndicator size="small" color={highlight} />
      ) : (
        <Feather name="check" size={24} color={highlight} />
      )}
    </View>
  );
}

/** One label as a row: its symbol, its name and a pencil. */
export default function LabelCard({
  label,
  isChosen = false,
  isSaving = false,
  disabled = false,
  onCard = false,
  onPress,
  onEdit,
}: LabelCardProps) {
  const theme = useColorScheme() ?? "light";
  const isSkeleton = useIsSkeleton();
  const surface = useRowSurface(onCard);
  const isOff = isSaving || disabled;
  const isMarked = isChosen && !isSkeleton;

  return (
    <View
      testID={`label-card-${label.id}`}
      className="min-h-[64px] mb-[8px] pr-[6px] flex-row items-center rounded-[22px]"
      style={{
        backgroundColor: isMarked ? `${Colors[theme].highlight}24` : surface,
      }}
    >
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label.description}
          accessibilityState={{
            selected: isChosen,
            busy: isChosen && isSaving,
          }}
          disabled={isOff || isSkeleton}
          onPress={onPress}
          className={`${FACE_CLASS_NAME} active:opacity-70`}
        >
          <LabelFace label={label} />
          {isMarked && <ChosenMark isSaving={isSaving} />}
        </Pressable>
      ) : (
        <View className={FACE_CLASS_NAME}>
          <LabelFace label={label} />
        </View>
      )}
      <IconButton
        icon="edit"
        accessibilityLabel={`Edit ${label.description}`}
        disabled={isOff}
        onPress={onEdit}
      />
    </View>
  );
}
