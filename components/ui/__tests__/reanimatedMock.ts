/**
 * A stand-in for react-native-reanimated, whose worklets have no test runtime.
 * Animations end at once, and setting a shared value renders again, so styles
 * always show the final state. Use with:
 *
 *   jest.mock("react-native-reanimated", () =>
 *     jest.requireActual("@/components/ui/__tests__/reanimatedMock"));
 */
import { useState } from "react";
import { View } from "react-native";

export const withTiming = jest.fn((toValue: number, _config?: object) => toValue);

export const Easing = { bezier: () => undefined };

export function useSharedValue<Value>(initial: Value) {
  const [value, set] = useState(initial);
  return { value, get: () => value, set };
}

export const useAnimatedStyle = <Style>(updater: () => Style): Style => updater();

const Animated = { View };
export default Animated;
