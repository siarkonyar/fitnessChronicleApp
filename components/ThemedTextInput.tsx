import { forwardRef } from "react";
import { TextInput, type TextInputProps, type TextInputInstance } from "react-native";

import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { useThemeColor } from "@/hooks/useThemeColor";

export type ThemedTextInputProps = TextInputProps & {
  lightColor?: string;
  darkColor?: string;
};

export const ThemedTextInput = forwardRef<TextInputInstance, ThemedTextInputProps>(
  function ThemedTextInput({ style, lightColor, darkColor, ...otherProps }, ref) {
    const color = useThemeColor({ light: lightColor, dark: darkColor }, "text");
    const block = useSkeletonBlock();
    return (
      <TextInput
        ref={ref}
        style={[{ color }, style, block]}
        {...otherProps}
        placeholderTextColor={block?.color ?? otherProps.placeholderTextColor}
      />
    );
  },
);
