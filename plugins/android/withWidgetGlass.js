const { withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const RES = "app/src/main/res";

// A square of 24 by 24 with round corners. Each square of the grid scales it.
const roundedSquare = (inset) => {
  const radius = 7.5 - inset;
  const end = 24 - inset;
  const side = 24 - 2 * (inset + radius);
  const arc = (x, y) => `a${radius},${radius} 0 0 1 ${x},${y}`;
  return [
    `M${inset + radius},${inset}`,
    `h${side}${arc(radius, radius)}`,
    `v${side}${arc(-radius, radius)}`,
    `H${24 - end + radius}${arc(-radius, -radius)}`,
    `v${-side}${arc(radius, -radius)}z`,
  ].join("");
};

const vector = (paths) => `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
  xmlns:aapt="http://schemas.android.com/aapt"
  android:width="24dp" android:height="24dp"
  android:viewportWidth="24" android:viewportHeight="24">
${paths}
</vector>
`;

const gradient = (attribute, [endX, endY], stops) => `    <aapt:attr name="android:${attribute}">
      <gradient android:type="linear"
        android:startX="0" android:startY="0"
        android:endX="${endX}" android:endY="${endY}">
${stops
  .map(
    ([offset, color]) =>
      `        <item android:offset="${offset}" android:color="${color}" />`,
  )
  .join("\n")}
      </gradient>
    </aapt:attr>`;

const panel = (corners) => `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <gradient android:type="linear" android:angle="270"
    android:startColor="#3DFFFFFF" android:centerColor="#0AFFFFFF" android:endColor="#14FFFFFF" />
${corners}</shape>
`;

/** White only: the colours come from the app, in widgets/types.ts. */
const DRAWABLES = {
  "drawable/training_widget_square.xml": vector(
    `  <path android:fillColor="#FFFFFFFF" android:pathData="${roundedSquare(0)}" />`,
  ),
  "drawable/training_widget_square_light.xml": vector(
    `  <path android:pathData="${roundedSquare(0)}">
${gradient("fillColor", [0, 14.4], [[0, "#57FFFFFF"], [1, "#00FFFFFF"]])}
  </path>
  <path android:strokeWidth="1" android:pathData="${roundedSquare(0.5)}">
${gradient("strokeColor", [24, 24], [[0, "#BFFFFFFF"], [0.5, "#14FFFFFF"], [1, "#66FFFFFF"]])}
  </path>`,
  ),
  "drawable/training_widget_panel_light.xml": panel(""),
  // Android 12 and newer round the widget, so there its edge catches light too.
  "drawable-v31/training_widget_panel_light.xml": panel(
    `  <stroke android:width="1dp" android:color="#59FFFFFF" />
  <corners android:radius="@android:dimen/system_app_widget_background_radius" />
`,
  ),
};

/** Adds the light that makes the Android widget look like glass. */
const withWidgetGlass = (config) =>
  withDangerousMod(config, [
    "android",
    async (modConfig) => {
      for (const [name, xml] of Object.entries(DRAWABLES)) {
        const file = path.join(
          modConfig.modRequest.platformProjectRoot,
          RES,
          name,
        );
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, xml);
      }
      return modConfig;
    },
  ]);

module.exports = withWidgetGlass;
module.exports.DRAWABLES = DRAWABLES;
