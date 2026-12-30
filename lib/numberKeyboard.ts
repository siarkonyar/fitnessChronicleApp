import { Platform, type TextInputProps } from "react-native";

/**
 * The return key of a field with a number keyboard.
 *
 * On iOS these keyboards have no return key. Naming one adds a see-through bar
 * above the keyboard, which takes the taps meant for what shows behind it.
 * There the keyboard closes with a tap outside the field or by dragging it down.
 */
export const NUMBER_RETURN_KEY: TextInputProps["returnKeyType"] =
  Platform.OS === "ios" ? undefined : "done";
