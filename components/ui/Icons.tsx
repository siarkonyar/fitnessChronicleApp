import {
  SKELETON_TEXT_COLOR,
  useSkeletonBlock,
} from "@/components/ui/SkeletonScope";
import {
  Feather as BaseFeather,
  FontAwesome6 as BaseFontAwesome6,
} from "@expo/vector-icons";
import BaseMaterialIcons from "@expo/vector-icons/MaterialIcons";
import React, { type ComponentProps } from "react";

/**
 * The app's icon sets, drawn as rounded blocks inside a loading SkeletonScope.
 * The icon itself still renders, so it keeps its exact size.
 */

export type MaterialIconName = keyof typeof BaseMaterialIcons.glyphMap;
export type FeatherIconName = keyof typeof BaseFeather.glyphMap;

function useIconBlock(size: number | undefined) {
  const block = useSkeletonBlock();
  if (!block) return null;

  return {
    color: SKELETON_TEXT_COLOR,
    style: {
      ...block,
      borderRadius: (size ?? 0) / 2,
      overflow: "hidden" as const,
    },
  };
}

export function Feather({
  style,
  ...rest
}: ComponentProps<typeof BaseFeather>) {
  const block = useIconBlock(rest.size);
  return <BaseFeather {...rest} {...block} style={[style, block?.style]} />;
}

export function MaterialIcons({
  style,
  ...rest
}: ComponentProps<typeof BaseMaterialIcons>) {
  const block = useIconBlock(rest.size);
  return (
    <BaseMaterialIcons {...rest} {...block} style={[style, block?.style]} />
  );
}

export function FontAwesome6({
  style,
  ...rest
}: ComponentProps<typeof BaseFontAwesome6>) {
  const block = useIconBlock(rest.size);
  return (
    <BaseFontAwesome6 {...rest} {...block} style={[style, block?.style]} />
  );
}
