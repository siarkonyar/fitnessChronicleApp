import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";

/** Cream or grey: stands out on a white or dark card. */
export const paperColor = (theme: "light" | "dark"): string =>
  theme === "dark" ? Colors.dark.inputBackground : Colors.light.background;

/** The dark head of a card, in both themes. Its text is white. */
export const darkHeadColor = (theme: "light" | "dark"): string =>
  theme === "dark" ? Colors.dark.inputBackground : Colors.light.text;

/**
 * The fill of a rounded row. On the page or a sheet that is the card colour,
 * which would hardly show on a card.
 */
export function useRowSurface(onCard: boolean): string {
  const theme = useColorScheme() ?? "light";
  return onCard ? paperColor(theme) : Colors[theme].cardBackground;
}
