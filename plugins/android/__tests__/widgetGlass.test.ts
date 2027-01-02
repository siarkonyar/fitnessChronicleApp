import { readFileSync } from "fs";
import { join } from "path";
import { DRAWABLES } from "../withWidgetGlass";

test.each([
  ["TrainingWidgetAndroid", 3],
  ["MonthWidgetAndroid", 3],
  ["ProgramWidgetAndroid", 8],
])("writes every drawable that %s asks for", (file, count) => {
  const widget = readFileSync(
    join(__dirname, `../../../widgets/${file}.tsx`),
    "utf8",
  );
  const names = [...widget.matchAll(/uri: "(\w+)"/g)].map(([, name]) => name);

  expect(names).toHaveLength(count);
  for (const name of names) {
    expect(Object.keys(DRAWABLES)).toContain(`drawable/${name}.xml`);
  }
});
