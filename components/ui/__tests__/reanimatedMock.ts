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

export const withDelay = <Value>(_ms: number, animation: Value): Value => animation;
export const withRepeat = <Value>(animation: Value, _times?: number): Value => animation;
export const withSequence = (...values: number[]) => values[values.length - 1];

export const Easing = {
  bezier: () => undefined,
  out: () => undefined,
  quad: undefined,
};

/** Clamped, whatever is asked for. */
export const interpolate = (value: number, input: number[], output: number[]): number => {
  const next = input.findIndex((edge) => value <= edge);
  if (next === 0) return output[0];
  if (next === -1) return output[output.length - 1];

  const share = (value - input[next - 1]) / (input[next] - input[next - 1]);
  return output[next - 1] + share * (output[next] - output[next - 1]);
};

export const useReducedMotion = () => false;

export function useSharedValue<Value>(initial: Value) {
  const [value, set] = useState(initial);
  return { value, get: () => value, set };
}

export const useAnimatedStyle = <Style>(updater: () => Style): Style => updater();

const Animated = { View };
export default Animated;
