/** Runs the text of both layouts, as trainingWidgets.test.ts does. */
import { MOON } from "../../plugins/android/withWidgetGlass";
import {
  EMPTY_PROGRAM_WIDGET,
  type DatedWorkout,
  type ProgramWidgetContent,
  type ProgramWidgetProps,
} from "../programTypes";

interface Node {
  type: string;
  props: { children?: unknown; modifiers?: unknown[]; [name: string]: unknown };
}
type Layout = (props: ProgramWidgetProps, environment: object) => Node;

const mockLayouts: string[] = [];
jest.mock("expo-widgets", () => ({
  createWidget: (_name: string, layout: string) => mockLayouts.push(layout),
}));
jest.mock("@expo/ui/swift-ui", () => ({}));
jest.mock("@expo/ui/swift-ui/modifiers", () => ({}));
jest.mock("@expo/ui/jetpack-compose", () => ({}));
jest.mock("@expo/ui/jetpack-compose/modifiers", () => ({}));

/* eslint-disable @typescript-eslint/no-require-imports */
require("../ProgramWidgetIos");
require("../ProgramWidgetAndroid");
/* eslint-enable @typescript-eslint/no-require-imports */

const COMPONENTS = [
  "Box", "Column", "Row", "Text", "HStack", "VStack", "ZStack",
  "RoundedRectangle", "Spacer", "Image",
];
const MODIFIERS = [
  "background", "fillMaxSize", "openURL", "size", "containerBackground", "font",
  "foregroundStyle", "frame", "opacity", "widgetURL", "aspectRatio", "padding",
  "strokeBorder", "lineLimit", "minimumScaleFactor", "scaleEffect",
];

const compile = (layout: string): Layout => {
  const jsx = (type: string, props: object) => ({ type, props });
  return new Function(
    "_jsx", "_jsxs", "_Fragment", ...COMPONENTS, ...MODIFIERS,
    `return (${layout})`,
  )(
    jsx, jsx, "react.fragment", ...COMPONENTS,
    ...MODIFIERS.map((name) => (...args: unknown[]) => [name, ...args]),
  );
};

const nodesIn = (value: unknown): Node[] => {
  if (Array.isArray(value)) return value.flatMap(nodesIn);
  if (!value || typeof value !== "object") return [];
  const node = value as Node;
  return [node, ...nodesIn(node.props.children)];
};

const exercises = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    name: `Exercise ${i + 1}`,
    sets: "4 × 8",
  }));
const workout = (when: string, title: string, count: number): DatedWorkout => ({
  when,
  title,
  symbol: "💪",
  exercises: exercises(count),
});
const program = (count: number | null): ProgramWidgetContent => ({
  kind: "program",
  program: "Push Pull Legs",
  position: "Day 5 of 7",
  today: count === null ? undefined : workout("", "Push", count),
  last: count === null ? { when: "Yesterday", title: "Legs", symbol: "🦵" } : undefined,
  next: [workout("Tomorrow", "Pull", 9), workout("In 2 days", "Rest", 0)],
});
const RECENT: Extract<ProgramWidgetContent, { kind: "recent" }> = {
  kind: "recent",
  summary: "1 day trained",
  week: ["M", "T", "W", "T", "F", "S", "S"].map((letter, i) => ({
    letter,
    state: i === 0 ? "trained" : i < 3 ? "untrained" : "coming",
    symbol: i === 0 ? "💪" : "",
  })),
  latest: workout("Yesterday", "Legs", 9),
  earlier: [workout("Monday", "Push", 2), workout("Last Friday", "Pull", 9)],
};
const CONTENTS: [string, ProgramWidgetContent][] = [
  ["a workout", program(6)],
  ["a long workout", program(12)],
  ["a workout without exercises", program(0)],
  ["a rest day", program(null)],
  ["the latest workouts", RECENT],
  ["one workout", { ...RECENT, earlier: [] }],
  ["two workouts", { ...RECENT, earlier: RECENT.earlier.slice(0, 1) }],
  ["a message", EMPTY_PROGRAM_WIDGET.fallback],
];

const NOW = new Date(2026, 11, 31, 18);
const draw = (index: number, content: ProgramWidgetContent, environment = {}) =>
  compile(mockLayouts[index])(
    { ...EMPTY_PROGRAM_WIDGET, days: { "2026-12-31": content } },
    { date: NOW, colorScheme: "light", ...environment },
  );
const textIn = (value: unknown) =>
  nodesIn(value)
    .filter(({ type }) => type === "Text")
    .map(({ props }) => String(props.children))
    .join("|");

describe.each([
  ["iPhone", 0],
  ["Android", 1],
])("the program on %s", (_phone, index) => {
  test("shows today's exercises and the next days", () => {
    const text = textIn(draw(index, program(6)));

    expect(text).toContain("Push Pull Legs|Day 5 of 7|Push");
    expect(text).toContain("Exercise 6|4 × 8");
    expect(text).toContain("Tomorrow|Pull");
    expect(text).toContain("In 2 days|Rest");
  });

  test("says how many exercises are left out", () => {
    expect(textIn(draw(index, program(12)))).toMatch(/\+ \d+ more/);
  });

  test("shows the rest day with only the label of the last workout", () => {
    const text = textIn(draw(index, program(null)));

    expect(text).toContain("Today|Rest|Yesterday|Legs|🦵|Tomorrow");
  });

  test("falls back to opening the app when a day is missing", () => {
    const text = textIn(draw(index, program(6), { date: new Date(2027, 5, 1) }));

    expect(text).toContain("Open Hercule");
  });
});

test("draws the same moon on both phones", () => {
  for (const line of MOON) expect(mockLayouts[0]).toContain(`"${line}"`);
});

describe.each([
  [250, 250],
  [340, 360],
  [400, 300],
])("an Android widget of %i by %i", (width, height) => {
  interface Size {
    width: number;
    height: number;
  }
  /** The room a part takes; each one on Android has a fixed size. */
  const measure = (value: unknown): Size => {
    if (Array.isArray(value)) throw new Error("measure one node at a time");
    if (!value || typeof value !== "object") return { width: 0, height: 0 };
    const { type, props } = value as Node;
    const fixed = (props.modifiers as [string, number, number][] | undefined)?.find(
      ([name]) => name === "size",
    );
    const children = [props.children].flat(Infinity).map(measure);
    const all = (key: keyof Size) => children.map((child) => child[key]);
    const sum = (key: keyof Size) => all(key).reduce((a, b) => a + b, 0);
    const max = (key: keyof Size) => Math.max(0, ...all(key));
    const content = {
      width: type === "Row" ? sum("width") : max("width"),
      height:
        type === "Column" || type === "react.fragment"
          ? sum("height")
          : max("height"),
    };
    if (type === "Text") {
      const { fontSize } = props.style as { fontSize: number };
      return { width: 0, height: fontSize * 1.2 };
    }
    if (!fixed) return content;
    const [, fixedWidth, fixedHeight] = fixed;
    // Half a dp is lost in rounding and cannot be seen.
    expect(content.width).toBeLessThanOrEqual(fixedWidth + 0.5);
    expect(content.height).toBeLessThanOrEqual(fixedHeight + 0.5);
    return { width: fixedWidth, height: fixedHeight };
  };

  test.each(CONTENTS)("fits %s", (_name, content) => {
    const root = draw(1, content, { widgetSize: { width, height } });
    const room = measure(root);

    expect(room.width).toBeLessThanOrEqual(width - 28);
    expect(room.height).toBeLessThanOrEqual(height - 28);
    for (const { props } of nodesIn(root)) {
      expect([props.children].flat(Infinity).length).toBeLessThanOrEqual(10);
    }
  });
});
