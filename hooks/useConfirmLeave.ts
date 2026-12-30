import { usePreventRemove } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";

/**
 * Asks before a page with unsaved changes is left, by its back button, Android's
 * Back or a swipe. Opening another page above it does not ask.
 */
export function useConfirmLeave(hasChanges: boolean): void {
  const [isLeaving, setIsLeaving] = useState(false);

  usePreventRemove(hasChanges && !isLeaving, ({ repeat }) => {
    Alert.alert(
      "Discard your changes?",
      "What you entered is not saved and will be lost.",
      [
        { text: "Keep editing", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            setIsLeaving(true);
            repeat();
          },
        },
      ],
    );
  });
}
