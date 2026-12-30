import { View } from "react-native";

/**
 * Lets views be measured in a layout effect, which the runner's own mock
 * cannot. Every view gets this height, the header's extra pixel included.
 */
export const setMeasuredHeight = (height: number) =>
  Object.assign((View as unknown as { prototype: object }).prototype, {
    getBoundingClientRect: () => ({ height }),
  });
