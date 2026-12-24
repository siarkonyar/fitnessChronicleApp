import { SKELETON_TEXT_COLOR } from "@/components/ui/SkeletonScope";
import { Colors } from "@/constants/Colors";
import { StyleSheet } from "react-native";

/** The part of a rendered host element these helpers read. */
export interface HostNode {
  type: string;
  props: Record<string, unknown>;
  children: (HostNode | string)[] | null;
}

export type RenderedTree = HostNode | HostNode[] | null;

const toNodes = (tree: RenderedTree): HostNode[] =>
  tree === null ? [] : Array.isArray(tree) ? tree : [tree];

const styleOf = (node: HostNode): Record<string, unknown> =>
  (StyleSheet.flatten(node.props.style as object) as
    Record<string, unknown> | undefined) ?? {};

/** Text in one of these colours is part of a skeleton. */
const HIDDEN_TEXT_COLORS: unknown[] = [
  SKELETON_TEXT_COLOR,
  Colors.light.skeleton,
  Colors.dark.skeleton,
];

/**
 * Text a user could still read. Empty while everything is a skeleton, so a
 * new element that skips the skeleton-aware components shows up here by name.
 */
export function readableText(
  tree: RenderedTree,
  inherited?: unknown,
): string[] {
  return toNodes(tree).flatMap((node) => {
    const color = styleOf(node).color ?? inherited;

    return (node.children ?? []).flatMap((child) => {
      if (typeof child !== "string") return readableText(child, color);
      return HIDDEN_TEXT_COLORS.includes(color) || !child.trim() ? [] : [child];
    });
  });
}

/**
 * The nesting and layout classes of host elements, ignoring colours and wording. Text and
 * drawings count as one leaf: a skeleton draws its bar inside the text it
 * replaces, and a plain block in place of an SVG.
 */
export function layoutOf(tree: RenderedTree): unknown[] {
  return toNodes(tree).map((node) => {
    if (node.type === "Text") return "Text";
    if (node.type === "RNSVGSvgView") return ["View", "", []];

    const elements = (node.children ?? []).filter(
      (child): child is HostNode => typeof child !== "string",
    );
    return [node.type, node.props.className ?? "", layoutOf(elements)];
  });
}

const ACCENT_COLORS = [Colors.light, Colors.dark].flatMap((palette) => [
  palette.highlight,
  palette.secondary,
  palette.accentBlue,
  palette.accentPurple,
  palette.accentTeal,
  palette.success,
  palette.warning,
  palette.danger,
]);

/** Card surfaces look the same in a skeleton, tinted border included. */
const SURFACE_COLORS: unknown[] = [
  Colors.light.cardBorderColor,
  Colors.dark.cardBorderColor,
];

/**
 * Elements still painted in one of the app's accent colours. Empty in a
 * skeleton, whose blocks are all one grey. Card surfaces are left out.
 */
export function accentedElements(tree: RenderedTree): string[] {
  return toNodes(tree).flatMap((node) => {
    const className = String(node.props.className ?? "");
    const style = styleOf(node);
    const isAccented = [style.backgroundColor, style.borderColor].some(
      (color) =>
        !SURFACE_COLORS.includes(color) &&
        ACCENT_COLORS.some((accent) => String(color ?? "").startsWith(accent)),
    );
    const children = (node.children ?? []).flatMap((child) =>
      typeof child === "string" ? [] : accentedElements(child),
    );

    return isAccented ? [`${node.type} ${className}`, ...children] : children;
  });
}

/**
 * Elements that share out free height inside a SkeletonScope without `fill`.
 * Such a scope is only as tall as its content, so there is no free height, and
 * the native layout squashes the element once something above it resizes.
 */
export function collapsibleElements(tree: RenderedTree): string[] {
  return toNodes(tree).flatMap((node) => {
    const children = (node.children ?? []).filter(
      (child): child is HostNode => typeof child !== "string",
    );
    const isAutoHeightScope =
      node.props.accessibilityElementsHidden !== undefined &&
      styleOf(node).flex === undefined;
    const squashed = children
      .map((child) => String(child.props.className ?? ""))
      .filter((classes) => classes.split(" ").includes("flex-1"));

    return [
      ...(isAutoHeightScope ? squashed : []),
      ...collapsibleElements(children),
    ];
  });
}
