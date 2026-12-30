import AsyncStorage from '@react-native-async-storage/async-storage';

const HAPTICS_ENABLED_KEY = "hapticsEnabled";
const DEFAULT_REP_TYPE_KEY = "defaultRepType";
const DEFAULT_MEASUREMENT_KEY = "defaultMeasurement";

/**
 * Save haptics enabled state to storage
 */
export const saveHapticsEnabled = async (enabled: boolean): Promise<void> => {
  try {
    await AsyncStorage.setItem(HAPTICS_ENABLED_KEY, JSON.stringify(enabled));
  } catch (error) {
    console.error('Failed to save haptics setting:', error);
  }
};

/**
 * Get haptics enabled state from storage (defaults to true)
 */
export const getHapticsEnabled = async (): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(HAPTICS_ENABLED_KEY);
    return value !== null ? JSON.parse(value) : true;
  } catch (error) {
    console.error('Failed to get haptics setting:', error);
    return true;
  }
};

export const saveDefaultRepType = async (isFixed: boolean): Promise<void> => {
  try {
    await AsyncStorage.setItem(DEFAULT_REP_TYPE_KEY, JSON.stringify(isFixed));
  } catch (error) {
    console.error('Failed to save default rep type:', error);
  }
};

export const getDefaultRepType = async (): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(DEFAULT_REP_TYPE_KEY);
    return value !== null ? JSON.parse(value) : false;
  } catch (error) {
    console.error('Failed to get default rep type:', error);
    return false;
  }
};

export const saveDefaultMeasurement = async (measurement: "kg" | "lbs"): Promise<void> => {
  try {
    await AsyncStorage.setItem(DEFAULT_MEASUREMENT_KEY, measurement);
  } catch (error) {
    console.error('Failed to save default measurement:', error);
  }
};

export const getDefaultMeasurement = async (): Promise<"kg" | "lbs"> => {
  try {
    const value = await AsyncStorage.getItem(DEFAULT_MEASUREMENT_KEY);
    return value === "lbs" ? "lbs" : "kg";
  } catch (error) {
    console.error('Failed to get default measurement:', error);
    return "kg";
  }
};
