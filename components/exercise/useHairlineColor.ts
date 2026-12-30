import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";

/** The thin rule on an exercise card: the text colour, barely there. */
export function useHairlineColor(): string {
  const theme = useColorScheme() ?? "light";
  return `${Colors[theme].text}${theme === "dark" ? "1F" : "1A"}`;
}
