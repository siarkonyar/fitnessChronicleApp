import { TrainingWidget } from "./TrainingWidgetAndroid";
import { EMPTY_WIDGET, SMALL_TRAINING_WIDGET_NAME } from "./types";
import { createWidget } from "expo-widgets";

/**
 * The same grid in a narrower widget. Android lists every size in its picker as
 * a widget of its own; on an iPhone it is a second size of the one widget.
 */
export default createWidget(
  SMALL_TRAINING_WIDGET_NAME,
  TrainingWidget,
  EMPTY_WIDGET,
);
