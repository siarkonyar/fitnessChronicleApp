import { useColorScheme } from "@/hooks/useColorScheme";
import { useWidgetDays } from "@/hooks/useWidgetDays";
import { programWidgetDays } from "@/lib/programWidget";
import { programsQuery } from "@/lib/queries/program";
import { userSettingsQuery } from "@/lib/queries/user";
import { showInProgramWidget } from "@/lib/trainingWidget";
import {
  EMPTY_PROGRAM_WIDGET,
  type ProgramWidgetProps,
} from "@/widgets/programTypes";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useWindowDimensions } from "react-native";

/**
 * Keeps the Home Screen widget with today's workout up to date, and empties it
 * when nobody is signed in. For the root of the app.
 */
export function useProgramWidget(): void {
  const { uid, today, days } = useWidgetDays();
  const { fontScale } = useWindowDimensions();
  const theme = useColorScheme();
  const { data: settings } = useQuery({
    ...userSettingsQuery(),
    enabled: !!uid,
  });
  const { data: programs } = useQuery({ ...programsQuery(), enabled: !!uid });

  // Compared as text, so that the widget is drawn again only for a change.
  let content: string | null = null;
  if (!uid) {
    content = JSON.stringify(EMPTY_PROGRAM_WIDGET);
  } else if (days && settings && programs) {
    const { logs, assignments, labels } = days;
    const props: ProgramWidgetProps = {
      ...EMPTY_PROGRAM_WIDGET,
      days: programWidgetDays({
        today,
        settings,
        programs,
        labels,
        assignments,
        logs,
      }),
      fontScale,
    };
    content = JSON.stringify(props);
  }

  // A new theme sends the same content again, as in useTrainingWidget.
  useEffect(() => {
    if (content) showInProgramWidget(JSON.parse(content));
  }, [content, today, theme]);
}
