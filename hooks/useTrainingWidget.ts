import { useColorScheme } from "@/hooks/useColorScheme";
import { useWidgetDays } from "@/hooks/useWidgetDays";
import { showInWidget } from "@/lib/trainingWidget";
import { EMPTY_WIDGET, type TrainingWidgetProps } from "@/widgets/types";
import { useEffect } from "react";
import { useWindowDimensions } from "react-native";

/**
 * Keeps the Home Screen widgets with the user's days up to date, and empties
 * them when nobody is signed in. For the root of the app.
 */
export function useTrainingWidget(): void {
  const { uid, today, days } = useWidgetDays();
  const { fontScale } = useWindowDimensions();
  const theme = useColorScheme();

  // Compared as text, so that the widget is drawn again only for a change.
  let content: string | null = null;
  if (!uid) {
    content = JSON.stringify(EMPTY_WIDGET);
  } else if (days) {
    const symbolById = new Map(days.labels.map(({ id, label }) => [id, label]));
    const props: TrainingWidgetProps = {
      ...EMPTY_WIDGET,
      trainedDates: days.trainedDates,
      symbols: Object.fromEntries(
        days.assignments.flatMap(({ date, labelId }) => {
          const symbol = symbolById.get(labelId);
          return symbol ? [[date, symbol]] : [];
        }),
      ),
      fontScale,
    };
    content = JSON.stringify(props);
  }

  // Android draws the widget in the theme of that moment and does not follow a
  // later change by itself, so a new theme sends the same content again.
  useEffect(() => {
    if (content) showInWidget(JSON.parse(content));
  }, [content, today, theme]);
}
