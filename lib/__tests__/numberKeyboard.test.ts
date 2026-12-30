/** The return key of the fields with a number keyboard. */
import { Platform } from "react-native";

const keyOn = (os: "ios" | "android") => {
  let key: unknown;
  jest.isolateModules(() => {
    jest.replaceProperty(Platform, "OS", os);
    key = jest.requireActual("@/lib/numberKeyboard").NUMBER_RETURN_KEY;
  });
  return key;
};

afterEach(() => {
  jest.restoreAllMocks();
});

test("names no key on iOS, which would add a bar that takes taps", () => {
  expect(keyOn("ios")).toBeUndefined();
});

test("closes the keyboard with its own key on Android", () => {
  expect(keyOn("android")).toBe("done");
});
