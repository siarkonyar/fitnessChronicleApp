import { readFileSync } from "fs";
import path from "path";
import { addWidgetSize } from "../withWidgetSize";

const SOURCE = path.join(
  path.dirname(require.resolve("expo-widgets/package.json")),
  "android/src/main/java/expo/modules/widgets/ExpoWidgetsPeekWidget.kt",
);

test("passes the size on to the widget, and only once", () => {
  const patched = addWidgetSize(readFileSync(SOURCE, "utf8"));

  expect(patched).toContain('"widgetSize" to mapOf(');
  expect(addWidgetSize(patched)).toBe(patched);
});

test("stops the build when expo-widgets has other code there", () => {
  expect(() => addWidgetSize("class ExpoWidgetsPeekWidget")).toThrow();
});
