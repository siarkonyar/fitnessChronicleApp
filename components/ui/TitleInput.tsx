import {
  ThemedTextInput,
  type ThemedTextInputProps,
} from "@/components/ThemedTextInput";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import React from "react";

type TitleInputProps = Omit<
  ThemedTextInputProps,
  "className" | "placeholderTextColor" | "selectionColor" | "cursorColor"
>;

/** The name of what a form is about, typed as the large title of the page. */
export function TitleInput(props: TitleInputProps) {
  const { mutedText, highlight } = Colors[useColorScheme() ?? "light"];

  return (
    <ThemedTextInput
      placeholderTextColor={mutedText}
      selectionColor={highlight}
      cursorColor={highlight}
      autoCapitalize="words"
      returnKeyType="done"
      className="w-full h-[44px] p-0 text-4xl font-bold tracking-[-1.26px]"
      {...props}
    />
  );
}
