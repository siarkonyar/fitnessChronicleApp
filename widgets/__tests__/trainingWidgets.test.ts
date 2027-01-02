/**
 * The build turns each widget into the text of a function, which runs without
 * any import. These tests run that text the same way, for both phones.
 */
import { EMPTY_WIDGET, WIDGET_WEEKS, type TrainingWidgetProps } from "../types";

interface Node {
  type: string;
  key?: string;
  props: { children?: unknown; modifiers?: unknown[]; [name: string]: unknown };
}
type Layout = (props: TrainingWidgetProps, environment: object) => Node;

const mockLayouts: string[] = [];
jest.mock("expo-widgets", () => ({
  createWidget: (_name: string, layout: string) => mockLayouts.push(layout),
}));
jest.mock("@expo/ui/swift-ui", () => ({}));
jest.mock("@expo/ui/swift-ui/modifiers", () => ({}));
jest.mock("@expo/ui/jetpack-compose", () => ({}));
jest.mock("@expo/ui/jetpack-compose/modifiers", () => ({}));

const COMPONENTS = [
  "Box", "Column", "Row", "Text", "HStack", "VStack", "ZStack", "RoundedRectangle", "Spacer",
  "Image",
];
const MODIFIERS = [
  "background", "cornerRadius", "fillMaxSize", "openURL", "size", "width",
  "containerBackground", "font", "foregroundStyle", "frame", "opacity", "widgetURL",
  "aspectRatio", "layoutPriority", "padding", "strokeBorder",
];

const compile = (layout: string): Layout => {
  const jsx = (type: string, props: object, key?: string) => ({ type, props, key });
  const names = ["_jsx", "_jsxs", ...COMPONENTS, ...MODIFIERS];
  const values = [
    jsx,
    jsx,
    ...COMPONENTS,
    ...MODIFIERS.map((name) => (...args: unknown[]) => [name, ...args]),
  ];
  return new Function(...names, `return (${layout})`)(...values);
};

const nodesIn = (value: unknown): Node[] => {
  if (Array.isArray(value)) return value.flatMap(nodesIn);
  if (!value || typeof value !== "object") return [];
  const node = value as Node;
  return [node, ...nodesIn(node.props.children)];
};

/* eslint-disable @typescript-eslint/no-require-imports */
require("../TrainingWidgetIos");
require("../TrainingWidgetAndroid");
require("../TrainingWidgetSmallAndroid");
require("../MonthWidgetIos");
require("../MonthWidgetAndroid");
/* eslint-enable @typescript-eslint/no-require-imports */

// A Thursday.
const NOW = new Date(2026, 11, 31, 18);
const PROPS: TrainingWidgetProps = {
  ...EMPTY_WIDGET,
  trainedDates: ["2026-12-28", "2026-12-29"],
  symbols: { "2026-12-29": "💪", "2026-12-30": "🦵" },
};

describe.each([
  ["iPhone", 0],
  ["Android", 1],
])("the training days on %s", (_phone, index) => {
  const draw = (props = PROPS, environment: object = {}) =>
    nodesIn(
      compile(mockLayouts[index])(props, {
        date: NOW,
        colorScheme: "light",
        // Wide enough on Android for the most weeks.
        widgetSize: { width: 373, height: 180 },
        ...environment,
      }),
    );
  const dayOf = (nodes: Node[], date: string) =>
    nodes.find(({ key }) => key === date)!;
  const { trained, untrained } = EMPTY_WIDGET.colors.light;

  test("ends with this week and starts on a Monday", () => {
    const days = draw().filter(({ key }) => /^\d{4}-/.test(String(key)));

    expect(days).toHaveLength(WIDGET_WEEKS * 7);
    expect(days[0].key).toBe("2026-09-21");
    expect(days.at(-1)!.key).toBe("2027-01-03");
  });

  test("colours a trained day and mutes the others, with the label on top", () => {
    const nodes = draw();
    const plain = JSON.stringify(dayOf(nodes, "2026-12-28"));
    const labelled = JSON.stringify(dayOf(nodes, "2026-12-29"));
    const onlyLabel = JSON.stringify(dayOf(nodes, "2026-12-30"));

    expect(plain).toContain(trained);
    expect(labelled).toContain(trained);
    expect(labelled).toContain("💪");
    expect(onlyLabel).toContain(untrained);
    expect(onlyLabel).not.toContain(trained);
    expect(onlyLabel).toContain("🦵");
  });

  test("draws today like any other day", () => {
    const withoutKey = (date: string) => ({ ...dayOf(draw(), date), key: "" });

    // Neither has an exercise or a label.
    expect(withoutKey("2026-12-31")).toEqual(withoutKey("2026-12-27"));
  });

  test("leaves the coming days empty", () => {
    const text = JSON.stringify(dayOf(draw(), "2027-01-01"));

    expect(text).not.toContain(trained);
    expect(text).not.toContain(untrained);
  });

  test("lights a day without an exercise less than a trained one", () => {
    const { untrainedGlass, untrainedLight } = EMPTY_WIDGET.colors.dark;
    const light = index === 0 ? untrainedGlass.rim[0] : String(untrainedLight);
    const nodes = draw(PROPS, { colorScheme: "dark" });

    expect(JSON.stringify(dayOf(nodes, "2026-12-30"))).toContain(light);
    expect(JSON.stringify(dayOf(nodes, "2026-12-28"))).not.toContain(light);
  });

  test("uses the dark colours", () => {
    expect(JSON.stringify(draw(PROPS, { colorScheme: "dark" }))).toContain(
      EMPTY_WIDGET.colors.dark.untrained,
    );
  });
});

test("shows the last seven weeks in the small iPhone widget", () => {
  const days = nodesIn(
    compile(mockLayouts[0])(PROPS, { date: NOW, widgetFamily: "systemSmall" }),
  ).filter(({ key }) => /^\d{4}-/.test(String(key)));

  expect(days).toHaveLength(7 * 7);
  expect(days[0].key).toBe("2026-11-16");
  expect(days.at(-1)!.key).toBe("2027-01-03");
});

test("draws the small Android widget with the same layout", () => {
  expect(mockLayouts[2]).toBe(mockLayouts[1]);
});

test.each([
  [373, 210, 10],
  [290, 150, 10],
  [373, 100, 10],
  [600, 400, 10],
  [110, 110, 4],
  [160, 175, 4],
  [180, 220, 4],
])("fills an Android widget of %i by %i without leaving it", (width, height, fewestWeeks) => {
  const nodes = nodesIn(
    compile(mockLayouts[1])(PROPS, { date: NOW, widgetSize: { width, height } }),
  );
  const days = nodes.filter(({ key }) => /^\d{4}-/.test(String(key)));
  const weeks = days.length / 7;
  const [, side] = days[0].props.modifiers![0] as [string, number];
  const roomLeft = [width - 12 - side * weeks, height - 12 - side * 7];

  expect(weeks).toBeGreaterThanOrEqual(fewestWeeks);
  expect(weeks).toBeLessThanOrEqual(WIDGET_WEEKS);
  expect(Math.min(...roomLeft)).toBeGreaterThanOrEqual(0);
  // One more dp would not fit in both directions.
  expect(roomLeft[0] < weeks || roomLeft[1] < 7).toBe(true);
});

test("fades a day without an exercise on Android, not its colour", () => {
  const { trained, untrained, untrainedStrength } = EMPTY_WIDGET.colors.light;
  const text = JSON.stringify(
    compile(mockLayouts[1])(PROPS, { date: NOW, colorScheme: "light" }),
  );

  // Android ignores the opacity of a colour that tints an image.
  expect(trained).toMatch(/^#\w{6}$/);
  expect(untrained).toMatch(/^#\w{6}$/);
  expect(text).toContain(`"alpha":${untrainedStrength}`);
});

test("draws each iPhone square with one shape, to save memory", () => {
  const shapes = nodesIn(
    compile(mockLayouts[0])(PROPS, { date: NOW, colorScheme: "light" }),
  ).filter(({ type }) => type === "RoundedRectangle");

  expect(shapes).toHaveLength(WIDGET_WEEKS * 7);
});

test("keeps ten children at most in a row on Android, its limit", () => {
  const nodes = nodesIn(
    compile(mockLayouts[1])(PROPS, {
      date: NOW,
      widgetSize: { width: 373, height: 180 },
    }),
  );

  for (const { props } of nodes) {
    expect([props.children].flat(2).length).toBeLessThanOrEqual(10);
  }
});

describe.each([
  ["iPhone", 3],
  ["Android", 4],
])("the month on %s", (_phone, index) => {
  const draw = (date = NOW, widgetSize = { width: 340, height: 360 }) =>
    nodesIn(
      compile(mockLayouts[index])(PROPS, {
        date,
        colorScheme: "light",
        widgetSize,
      }),
    );
  const daysIn = (nodes: Node[]) =>
    nodes.filter(({ key }) => /^\d{4}-/.test(String(key)));
  const textOf = (nodes: Node[], date: string) =>
    JSON.stringify(nodes.find(({ key }) => key === date));
  const { trained } = EMPTY_WIDGET.colors.light;

  test.each([
    // Starts on a Monday and fills four weeks exactly.
    [new Date(2027, 1, 10), "February 2027", 28, 28],
    // Starts on a Sunday and needs six weeks.
    [new Date(2026, 10, 10), "November 2026", 30, 42],
    [new Date(2028, 1, 10), "February 2028", 29, 35],
  ])("shows every day of the month under its weekday: %s", (date, title, days, slots) => {
    const nodes = draw(date);

    expect(daysIn(nodes)).toHaveLength(days);
    expect(nodes.filter(({ key }) => String(key).startsWith("empty-"))).toHaveLength(
      slots - days,
    );
    expect(JSON.stringify(nodes[0])).toContain(title);
  });

  test("shows the date, the label and whether it was trained", () => {
    const nodes = draw();

    expect(textOf(nodes, "2026-12-29")).toContain("💪");
    expect(textOf(nodes, "2026-12-29")).toContain('"29"');
    expect(textOf(nodes, "2026-12-29")).toContain(trained);
    expect(textOf(nodes, "2026-12-30")).not.toContain(trained);
  });

  test("shows only the date of a coming day", () => {
    const text = textOf(draw(new Date(2026, 11, 28)), "2026-12-29");

    expect(text).toContain('"29"');
    expect(text).not.toContain("💪");
    expect(text).not.toContain(trained);
  });
});

test.each([
  [250, 250],
  [340, 360],
  [400, 260],
])("keeps the Android month inside a widget of %i by %i", (width, height) => {
  // Six weeks, the tallest month.
  const nodes = nodesIn(
    compile(mockLayouts[4])(PROPS, {
      date: new Date(2026, 10, 10),
      widgetSize: { width, height },
    }),
  );
  const day = nodes.find(({ key }) => key === "2026-11-01")!;
  const [, slot] = day.props.modifiers![0] as [string, number];

  expect(slot * 7).toBeLessThanOrEqual(width - 20);
  expect(slot * 6 + 48).toBeLessThanOrEqual(height - 20);
  for (const { props } of nodes) {
    expect([props.children].flat(2).length).toBeLessThanOrEqual(10);
  }
});
