import SetMark from "@/components/exercise/SetMark";
import { useHairlineColor } from "@/components/exercise/useHairlineColor";
import ThemedBottomSheetModal from "@/components/ThemedBottomSheetModal";
import { Feather } from "@/components/ui/Icons";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { setTypesFor, type SetType, type SetTypeInfo } from "@/lib/setTypes";
import type { Measure } from "@/lib/setValues";
import { BottomSheetScrollView, type BottomSheetModal } from "@gorhom/bottom-sheet";
import React from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CORNER_RADIUS = 32;
/** Space under the list on a phone without a home indicator. */
const MIN_BOTTOM_PADDING = 16;

export interface SetTypeSheetProps {
  /** Opens and closes the sheet; it does not close itself on a choice. */
  ref: React.Ref<BottomSheetModal>;
  value: SetType;
  /** The unit of the set. Not every type goes with time, distance or steps. */
  measure?: Measure;
  onChange: (type: SetType) => void;
}

function TypeRow({
  type,
  isChosen,
  onPress,
}: {
  type: SetTypeInfo;
  isChosen: boolean;
  onPress: () => void;
}) {
  const theme = useColorScheme() ?? "light";
  const line = useHairlineColor();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${type.name}. ${type.note}`}
      accessibilityState={{ selected: isChosen }}
      onPress={onPress}
      className="min-h-[68px] flex-row items-center border-t active:opacity-70"
      style={{ borderTopColor: line }}
    >
      <View className="w-[60px] items-start">
        <SetMark setType={type.id} number={1} size="large" />
      </View>
      <View className="flex-1">
        <SkeletonText
          className="text-base leading-[22px] font-semibold"
          style={{ color: Colors[theme].text }}
        >
          {type.name}
        </SkeletonText>
        <SkeletonText
          className="text-sm leading-[20px]"
          style={{ color: Colors[theme].mutedText }}
        >
          {type.note}
        </SkeletonText>
      </View>
      <View className="w-[24px] items-center">
        {isChosen && (
          <Feather name="check" size={22} color={Colors[theme].highlight} />
        )}
      </View>
    </Pressable>
  );
}

/** Picks the type of a set. Opens above any sheet it is used in. */
export default function SetTypeSheet({
  ref,
  value,
  measure = "kg",
  onChange,
}: SetTypeSheetProps) {
  const theme = useColorScheme() ?? "light";
  const line = useHairlineColor();
  const insets = useSafeAreaInsets();

  return (
    <ThemedBottomSheetModal
      ref={ref}
      // The default would close the sheet the set is being edited in.
      stackBehavior="push"
      // Otherwise a screen reader sees the whole sheet as one element.
      accessible={false}
      backgroundStyle={{
        backgroundColor: Colors[theme].cardBackground,
        borderTopLeftRadius: CORNER_RADIUS,
        borderTopRightRadius: CORNER_RADIUS,
        borderTopWidth: 0,
      }}
      handleStyle={{ paddingTop: 12, paddingBottom: 16 }}
      handleIndicatorStyle={{ width: 36, height: 4, backgroundColor: line }}
    >
      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: Math.max(insets.bottom, MIN_BOTTOM_PADDING),
        }}
      >
        <SkeletonText
          accessibilityRole="header"
          className="pb-[8px] text-xl leading-[28px] font-bold tracking-[-0.4px]"
          style={{ color: Colors[theme].text }}
        >
          Set type
        </SkeletonText>
        {setTypesFor(measure).map((type) => (
          <TypeRow
            key={type.id}
            type={type}
            isChosen={type.id === value}
            onPress={() => onChange(type.id)}
          />
        ))}
      </BottomSheetScrollView>
    </ThemedBottomSheetModal>
  );
}
