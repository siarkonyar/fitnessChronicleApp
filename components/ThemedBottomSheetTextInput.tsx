import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { forwardRef, type ComponentProps } from "react";
import type { TextInputInstance, TextInputProps } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

export type ThemedBottomSheetTextInputProps = TextInputProps & {
  lightColor?: string;
  darkColor?: string;
};

export const ThemedBottomSheetTextInput = forwardRef<
  TextInputInstance,
  ThemedBottomSheetTextInputProps
>(function ThemedBottomSheetTextInput(
  { style, lightColor, darkColor, ...otherProps },
  ref,
) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, "text");
  return (
    <BottomSheetTextInput
      // Gorhom hands out React Native's own input, but types it as a wrapper.
      ref={ref as ComponentProps<typeof BottomSheetTextInput>["ref"]}
      style={[{ color }, style]}
      {...otherProps}
    />
  );
});
