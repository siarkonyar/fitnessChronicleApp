import { setHourlyRefresh } from "../withWidgetRefresh";

const info = (millis: string) =>
  `<appwidget-provider android:updatePeriodMillis="${millis}" />`;

test("draws the widget every hour", () => {
  expect(setHourlyRefresh(info("0"))).toBe(info("3600000"));
});

test("changes nothing the second time", () => {
  expect(setHourlyRefresh(info("3600000"))).toBe(info("3600000"));
});

test("stops the build when expo-widgets writes something else", () => {
  expect(() => setHourlyRefresh("<appwidget-provider />")).toThrow();
});
