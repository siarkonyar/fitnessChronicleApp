import type GlassUnitSwitchType from "@/components/exercise/GlassUnitSwitch";
import UnitPill, { type UnitSwitchProps } from "@/components/exercise/UnitPill";
import { useIsSkeleton } from "@/components/ui/SkeletonScope";
import { requireOptionalNativeModule } from "expo";
import React from "react";
import { Platform } from "react-native";

/** Null on Android, and in an iOS build made before @expo/ui was added. */
const GlassUnitSwitch: typeof GlassUnitSwitchType | null =
  Platform.OS === "ios" && requireOptionalNativeModule("ExpoUI")
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("@/components/exercise/GlassUnitSwitch").default
    : null;

/** Switches a form between kilograms and pounds. */
export default function UnitToggle(props: UnitSwitchProps) {
  const isSkeleton = useIsSkeleton();

  return GlassUnitSwitch && !isSkeleton ? (
    <GlassUnitSwitch {...props} />
  ) : (
    <UnitPill {...props} />
  );
}
