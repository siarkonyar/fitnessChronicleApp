import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";

type Theme = "light" | "dark";

/** The text colour, made nearly transparent. */
const tint = (theme: Theme, lightAlpha: string, darkAlpha: string): string =>
  `${Colors[theme].text}${theme === "dark" ? darkAlpha : lightAlpha}`;

/** The fill of something that is off, or that others are raised from. */
export const faintFillColor = (theme: Theme): string => tint(theme, "0F", "14");

/** What a large field shows while it is empty. */
export const placeholderColor = (theme: Theme): string =>
  tint(theme, "4D", "52");

/** The thin rule between rows, and under a field. */
export function useHairlineColor(): string {
  return tint(useColorScheme() ?? "light", "1A", "1F");
}
