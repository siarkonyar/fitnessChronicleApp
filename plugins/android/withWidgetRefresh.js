const { withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const WIDGET_INFOS = [
  "training_widget_info.xml",
  "training_widget_small_info.xml",
  "month_widget_info.xml",
  "program_widget_info.xml",
];
const NEVER = 'android:updatePeriodMillis="0"';
const HOURLY = 'android:updatePeriodMillis="3600000"';

const setHourlyRefresh = (xml) => {
  if (xml.includes(HOURLY)) return xml;
  if (!xml.includes(NEVER)) {
    throw new Error("expo-widgets no longer writes the refresh time to change.");
  }
  return xml.replace(NEVER, HOURLY);
};

/**
 * Lets Android draw the widgets again every hour. expo-widgets does it only when
 * the app asks, so the grid would stay on the day the app was last open.
 *
 * List it before expo-widgets: the plugin listed last writes its files first.
 */
const withWidgetRefresh = (config) =>
  withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const folder = path.join(
        modConfig.modRequest.platformProjectRoot,
        "app/src/main/res/xml",
      );
      for (const name of WIDGET_INFOS) {
        const file = path.join(folder, name);
        fs.writeFileSync(file, setHourlyRefresh(fs.readFileSync(file, "utf8")));
      }
      return modConfig;
    },
  ]);

module.exports = withWidgetRefresh;
module.exports.setHourlyRefresh = setHourlyRefresh;
