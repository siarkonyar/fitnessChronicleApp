import { useLocalSearchParams } from "expo-router";

/** Route params that open a screen as a preview. See useIsDevPreview. */
export const DEV_PREVIEW_PARAMS = { preview: "true" } as const;

/**
 * True when Developer Tools opened this screen to look at it.
 *
 * A previewed screen must not save anything or move the user elsewhere. Always
 * false in release builds, so a deep link carrying the parameter cannot skip
 * onboarding there.
 */
export function useIsDevPreview(): boolean {
  const { preview } = useLocalSearchParams<{ preview?: string }>();

  return __DEV__ && preview === DEV_PREVIEW_PARAMS.preview;
}
