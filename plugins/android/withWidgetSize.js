const { withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const SOURCE =
  "android/src/main/java/expo/modules/widgets/ExpoWidgetsPeekWidget.kt";
const ENVIRONMENT = "val environment = getWidgetEnvironment(appContext)\n";
const WITH_SIZE = `val environment = getWidgetEnvironment(appContext) + mapOf(
      "widgetSize" to mapOf(
        "width" to size.width.value.toDouble(),
        "height" to size.height.value.toDouble()
      )
    )
`;

const addWidgetSize = (source) => {
  if (source.includes("widgetSize")) return source;
  if (!source.includes(ENVIRONMENT)) {
    throw new Error("expo-widgets no longer has the code that passes on the size.");
  }
  return source.replace(ENVIRONMENT, WITH_SIZE);
};

/**
 * Tells the widget how large it is, so that its grid can fill it. The Expo
 * docs describe environment.widgetSize, but version 58.0.35 does not set it.
 *
 * It changes expo-widgets in node_modules, from which the app is then built.
 * Remove this plugin once expo-widgets passes on the size itself.
 */
const withWidgetSize = (config) =>
  withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const manifest = require.resolve("expo-widgets/package.json", {
        paths: [modConfig.modRequest.projectRoot],
      });
      const file = path.join(path.dirname(manifest), SOURCE);
      fs.writeFileSync(file, addWidgetSize(fs.readFileSync(file, "utf8")));
      return modConfig;
    },
  ]);

module.exports = withWidgetSize;
module.exports.addWidgetSize = addWidgetSize;
