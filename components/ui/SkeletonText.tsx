import {
  SKELETON_TEXT_COLOR,
  useSkeletonBlock,
} from "@/components/ui/SkeletonScope";
import React, { createContext, useContext } from "react";
import { Text, type TextProps } from "react-native";

const InsideSkeletonTextContext = createContext(false);

/**
 * React Native's Text, drawn as a bar inside a loading SkeletonScope.
 *
 * The text is still laid out, so it takes exactly the room it will need. The
 * bar is the background of an inner span: it follows the words rather than the
 * text's whole box, and leaves the padding clear so stacked lines stay apart.
 */
export function SkeletonText({ style, children, ...rest }: TextProps) {
  const block = useSkeletonBlock();
  const isInsideSkeletonText = useContext(InsideSkeletonTextContext);

  if (!block) {
    return (
      <Text style={style} {...rest}>
        {children}
      </Text>
    );
  }

  const hiddenStyle = [style, { color: SKELETON_TEXT_COLOR, opacity: 1 }];

  // Nested text already sits on its parent's bar.
  if (isInsideSkeletonText) {
    return (
      <Text style={hiddenStyle} {...rest}>
        {children}
      </Text>
    );
  }

  return (
    <Text style={hiddenStyle} {...rest}>
      <Text style={{ backgroundColor: block.backgroundColor }}>
        <InsideSkeletonTextContext.Provider value>
          {children}
        </InsideSkeletonTextContext.Provider>
      </Text>
    </Text>
  );
}
