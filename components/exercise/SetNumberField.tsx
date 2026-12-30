import { NUMBER_RETURN_KEY } from "@/lib/numberKeyboard";
import { ThemedBottomSheetTextInput } from "@/components/ThemedBottomSheetTextInput";
import { ThemedTextInput } from "@/components/ThemedTextInput";
import { SkeletonText } from "@/components/ui/SkeletonText";
import { placeholderColor } from "@/components/ui/textTints";
import { Colors } from "@/constants/Colors";
import { useInsideBottomSheet } from "@/context/InsideBottomSheetContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  MAX_DECIMALS,
  MAX_WHOLE_DIGITS,
  parseDecimalInput,
  parseWholeInput,
} from "@/lib/setValues";
import React, { useRef } from "react";
import { Pressable, Text, View, type TextInputInstance } from "react-native";

const SIZES = {
  medium: "text-[48px] tracking-[-2.4px]",
  large: "text-[60px] tracking-[-3px]",
};

export interface SetNumberFieldProps {
  label: string;
  value: string;
  unit: string;
  onChange: (value: string) => void;
  /** Whole numbers only, without a decimal key on the keyboard. */
  isWhole?: boolean;
  /** How many digits a decimal number may have before its separator. */
  maxWholeDigits?: number;
  size?: keyof typeof SIZES;
}

/**
 * A large number with its unit. It empties when it gets the focus and goes
 * back to 0 when left empty.
 */
export default function SetNumberField({
  label,
  value,
  unit,
  onChange,
  isWhole = false,
  maxWholeDigits = MAX_WHOLE_DIGITS.kg,
  size = "large",
}: SetNumberFieldProps) {
  const theme = useColorScheme() ?? "light";
  const palette = Colors[theme];
  const numberClassName = `font-semibold tabular-nums ${SIZES[size]}`;
  const inputRef = useRef<TextInputInstance>(null);
  const TextInput = useInsideBottomSheet()
    ? ThemedBottomSheetTextInput
    : ThemedTextInput;

  const handleChangeText = (text: string) => {
    const accepted = isWhole
      ? parseWholeInput(text)
      : parseDecimalInput(text, maxWholeDigits);
    if (accepted !== null) onChange(accepted);
  };

  return (
    // The input is only as wide as its number, so the whole field focuses it.
    // An input does not grow reliably while something is typed, which cut the
    // number off. A hidden text of the same number gives it its width.
    <Pressable
      accessible={false}
      className="flex-1 min-w-0 h-[68px] flex-row items-baseline gap-[6px]"
      onPress={() => inputRef.current?.focus()}
    >
      <View className="shrink">
        <Text
          testID="number-width"
          className={`opacity-0 pr-[6px] ${numberClassName}`}
          numberOfLines={1}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {value || "0"}
        </Text>
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          value={value}
          onChangeText={handleChangeText}
          onFocus={() => onChange("")}
          onBlur={() => {
            if (!value) onChange("0");
          }}
          keyboardType={isWhole ? "number-pad" : "decimal-pad"}
          returnKeyType={NUMBER_RETURN_KEY}
          maxLength={maxWholeDigits + 1 + MAX_DECIMALS}
          placeholder="0"
          placeholderTextColor={placeholderColor(theme)}
          selectionColor={palette.highlight}
          cursorColor={palette.highlight}
          className={`absolute inset-0 p-0 ${numberClassName}`}
        />
      </View>
      <SkeletonText
        className="text-lg leading-[24px] font-medium"
        style={{ color: palette.mutedText }}
      >
        {unit}
      </SkeletonText>
    </Pressable>
  );
}
