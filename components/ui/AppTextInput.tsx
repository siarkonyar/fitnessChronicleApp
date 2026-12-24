import { useSkeletonBlock } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { forwardRef, useState } from "react";
import { TextInput, type TextInputProps, type TextInputInstance } from "react-native";

type AppTextInputProps = TextInputProps;

const AppTextInput = forwardRef<TextInputInstance, AppTextInputProps>(
  function AppTextInput(
    { style, className, onFocus, onBlur, ...props },
    ref,
  ) {
    const theme = useColorScheme() ?? "light";
    const block = useSkeletonBlock();
    const [isFocused, setIsFocused] = useState(false);

    const handleFocus: TextInputProps["onFocus"] = (e) => {
      setIsFocused(true);
      onFocus?.(e);
    };

    const handleBlur: TextInputProps["onBlur"] = (e) => {
      setIsFocused(false);
      onBlur?.(e);
    };

    return (
      <TextInput
        ref={ref}
        className={`p-3 rounded-xl ${className ?? ""}`}
        style={[
          {
            backgroundColor: Colors[theme].inputBackground,
            borderWidth: 2,
            borderColor: isFocused ? Colors[theme].highlight : "transparent",
            color: Colors[theme].text,
          },
          style,
          block,
        ]}
        placeholderTextColor={block?.color ?? Colors[theme].mutedText}
        onFocus={handleFocus}
        onBlur={handleBlur}
        {...props}
      />
    );
  },
);

export default AppTextInput;
