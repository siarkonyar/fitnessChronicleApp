import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getDefaultMeasurement,
  getDefaultRepType,
  getHapticsEnabled,
  saveDefaultMeasurement,
  saveDefaultRepType,
  saveHapticsEnabled,
} from "../offlineStorage";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("preferences", () => {
  test("haptics default to on, and remember being turned off", async () => {
    expect(await getHapticsEnabled()).toBe(true);

    await saveHapticsEnabled(false);

    expect(await getHapticsEnabled()).toBe(false);
  });

  test("haptics fall back to on when the stored value is unreadable", async () => {
    await AsyncStorage.setItem("hapticsEnabled", "maybe");

    expect(await getHapticsEnabled()).toBe(true);
  });

  test("rep type defaults to ranges, and remembers fixed reps", async () => {
    expect(await getDefaultRepType()).toBe(false);

    await saveDefaultRepType(true);

    expect(await getDefaultRepType()).toBe(true);
  });

  test("measurement defaults to kg and remembers lbs", async () => {
    expect(await getDefaultMeasurement()).toBe("kg");

    await saveDefaultMeasurement("lbs");

    expect(await getDefaultMeasurement()).toBe("lbs");
  });

  test.each(["LBS", "stone", "", "\"lbs\""])(
    "reads an unexpected stored measurement %p as kg",
    async (stored) => {
      await AsyncStorage.setItem("defaultMeasurement", stored);

      expect(await getDefaultMeasurement()).toBe("kg");
    },
  );

  test("falls back to defaults when storage itself fails", async () => {
    jest.spyOn(AsyncStorage, "getItem").mockRejectedValue(new Error("io"));

    expect(await getHapticsEnabled()).toBe(true);
    expect(await getDefaultRepType()).toBe(false);
    expect(await getDefaultMeasurement()).toBe("kg");
  });

  test("swallows a failure to save a preference", async () => {
    jest.spyOn(AsyncStorage, "setItem").mockRejectedValue(new Error("io"));

    await expect(saveHapticsEnabled(true)).resolves.toBeUndefined();
    await expect(saveDefaultRepType(true)).resolves.toBeUndefined();
    await expect(saveDefaultMeasurement("lbs")).resolves.toBeUndefined();
  });
});
