import { Slot, useNavigation } from "expo-router";
import React from "react";

export default function CreateProgramLayout() {
  const navigation = useNavigation();

  // The page draws its own header. Swiping back still works.
  React.useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  return <Slot />;
}
