/** The offline log page: only a name that can be read back is saved. */
import OfflineLogExercise from "@/app/offline/logExercise";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

const mockSave = jest.fn();
jest.mock("@/lib/offlineStorage", () => ({
  saveExerciseToStorage: (log: unknown) => mockSave(log),
}));
jest.mock("@/lib/firebase/exercise", () => ({
  getAllExerciseNames: () => Promise.resolve([]),
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));
jest.mock("@/components/exercise/AddSetCard", () => {
  const { Pressable, Text } = jest.requireActual("react-native");
  return {
    AddSetCard: ({ id, onRepsChange, onValueChange, onSetTypeChange }: any) => (
      <Pressable
        onPress={() => {
          onRepsChange(id, "5-6");
          onValueChange(id, "100");
          onSetTypeChange(id, "drop");
        }}
      >
        <Text>Fill set</Text>
      </Pressable>
    ),
  };
});
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));
jest.mock("expo-checkbox", () => ({ Checkbox: () => null }));
jest.mock("expo-router", () => ({ router: { dismiss: jest.fn() } }));
jest.mock("react-native-reanimated", () => {
  const { View } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: { View },
    Easing: { out: jest.fn(), cubic: jest.fn() },
    FadeInUp: { easing: jest.fn() },
    LinearTransition: undefined,
  };
});
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

async function logNamed(name: string) {
  await render(<OfflineLogExercise />, {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  await fireEvent.changeText(screen.getByLabelText("Exercise name"), name);
  await fireEvent.press(screen.getByText("+ Enter Set"));
  await fireEvent.press(screen.getByText("🏋️ Log Exercise"));
}

beforeEach(() => {
  jest.clearAllMocks();
  // The page reports to the console as well.
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
  jest.spyOn(console, "log").mockImplementation(() => undefined);
  mockSave.mockResolvedValue("offline-1");
});

afterEach(() => {
  jest.restoreAllMocks();
});

test.each([
  ["  ", "Please enter an exercise name"],
  ["ab", "Use at least 3 letters"],
  ["a".repeat(101), "Use at most 100 letters"],
])("does not save an exercise named %j", async (name, error) => {
  await logNamed(name);

  expect(screen.getByText(error)).toBeTruthy();
  expect(mockSave).not.toHaveBeenCalled();
});

test.each(["abs", "a".repeat(100)])(
  "saves an exercise named %s",
  async (name) => {
    await logNamed(name);

    expect(mockSave.mock.calls[0][0].activity).toBe(name);
  },
);

test("keeps the sets when the unit is switched", async () => {
  await render(<OfflineLogExercise />, {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  await fireEvent.changeText(screen.getByLabelText("Exercise name"), "squat");
  await fireEvent.press(screen.getByText("+ Enter Set"));
  await fireEvent.press(screen.getByText("Fill set"));

  await fireEvent.press(screen.getByText("Lbs"));
  await fireEvent.press(screen.getByText("🏋️ Log Exercise"));

  expect(mockSave.mock.calls[0][0].sets).toEqual([
    { measure: "lbs", setType: "drop", value: "100", reps: "5-6" },
  ]);
});
