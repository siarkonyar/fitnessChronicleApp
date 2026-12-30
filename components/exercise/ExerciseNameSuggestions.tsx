import { useHairlineColor } from "@/components/exercise/useHairlineColor";
import { Feather } from "@/components/ui/Icons";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { toTitleCase } from "@/lib/utils";
import React from "react";
import { Pressable, ScrollView, View } from "react-native";

const SHADOW = {
  shadowColor: Colors.light.text,
  shadowOffset: { width: 0, height: 12 },
  shadowOpacity: 0.16,
  shadowRadius: 16,
  elevation: 10,
};

interface GroupProps {
  title: string;
  names: readonly string[];
  onPick: (name: string) => void;
  onRemove?: (name: string) => void;
}

function Group({ title, names, onPick, onRemove }: GroupProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];
  const line = useHairlineColor();

  if (names.length === 0) return null;

  return (
    <View>
      <SkeletonText
        className="text-sm leading-[20px] font-medium"
        style={{ color: palette.mutedText }}
      >
        {title}
      </SkeletonText>
      {names.map((name, index) => (
        <View
          key={name}
          className={`flex-row items-center ${index < names.length - 1 ? "border-b" : ""}`}
          style={{ borderBottomColor: line }}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => onPick(name)}
            className="flex-1 min-h-[48px] justify-center active:opacity-70"
          >
            <SkeletonText
              className="text-base font-semibold tracking-[-0.16px]"
              style={{ color: palette.text }}
            >
              {toTitleCase(name)}
            </SkeletonText>
          </Pressable>
          {onRemove && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove from my exercises"
              onPress={() => onRemove(name)}
              className="w-[44px] h-[44px] -mr-[13px] items-center justify-center active:opacity-70"
            >
              <Feather name="x" size={18} color={palette.mutedText} />
            </Pressable>
          )}
        </View>
      ))}
    </View>
  );
}

export interface ExerciseNameSuggestionsProps {
  saved: readonly string[];
  builtIn: readonly string[];
  onPick: (name: string) => void;
  onRemoveSaved: (name: string) => void;
}

/** The list that hangs below the exercise name, over what is under it. */
export default function ExerciseNameSuggestions({
  saved,
  builtIn,
  onPick,
  onRemoveSaved,
}: ExerciseNameSuggestionsProps) {
  const theme = useColorScheme() ?? "light";
  const line = useHairlineColor();

  return (
    <View
      className="absolute top-full -left-[8px] -right-[8px] z-50 mt-[8px] rounded-[12px]"
      style={[SHADOW, { backgroundColor: Colors[theme].cardBackground }]}
    >
      {/* Clips the names at the corners; on the outer view that would also
          clip the shadow. */}
      <View
        className="max-h-[244px] rounded-[12px] border overflow-hidden"
        style={{ borderColor: line }}
      >
        <ScrollView
          contentContainerClassName="px-[16px] pt-[12px] pb-[4px] gap-[16px]"
          keyboardShouldPersistTaps="always"
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          <Group
            title="My exercises"
            names={saved}
            onPick={onPick}
            onRemove={onRemoveSaved}
          />
          <Group title="Suggestions" names={builtIn} onPick={onPick} />
        </ScrollView>
      </View>
    </View>
  );
}
