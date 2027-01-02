import { readFileSync } from "fs";
import { join } from "path";
import { DRAWABLES } from "../withWidgetGlass";

test("writes every drawable that the Android widget asks for", () => {
  const widget = readFileSync(
    join(__dirname, "../../../widgets/TrainingWidgetAndroid.tsx"),
    "utf8",
  );
  const names = [...widget.matchAll(/uri: "(\w+)"/g)].map(([, name]) => name);

  expect(names).toHaveLength(3);
  for (const name of names) {
    expect(Object.keys(DRAWABLES)).toContain(`drawable/${name}.xml`);
  }
});
