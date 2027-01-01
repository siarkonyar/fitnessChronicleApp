import {
  EMPTY_STREAK_WIDGET,
  EMPTY_TRAINING_WIDGET,
  EMPTY_WIDGETS,
} from "@/widgets/types";

const mockUpdateTimeline = jest.fn();
const mockUpdateSnapshot = jest.fn();
const mockUpdateStreak = jest.fn();
const mockNativeModule = jest.fn();

jest.mock("expo", () => ({
  requireOptionalNativeModule: (name: string) => mockNativeModule(name),
}));
const mockWidget = {
  updateTimeline: mockUpdateTimeline,
  updateSnapshot: mockUpdateSnapshot,
};
jest.mock("@/widgets/TrainingWidgetIos", () => ({
  __esModule: true,
  default: mockWidget,
}));
jest.mock("@/widgets/TrainingWidgetAndroid", () => ({
  __esModule: true,
  default: mockWidget,
}));
jest.mock("@/widgets/StreakWidgetIos", () => ({
  __esModule: true,
  default: { updateSnapshot: mockUpdateStreak },
}));
jest.mock("@/widgets/StreakWidgetAndroid", () => ({
  __esModule: true,
  default: { updateSnapshot: mockUpdateStreak },
}));

const { Platform } = jest.requireActual("react-native");
const { refreshTimes, showInWidgets } =
  jest.requireActual<typeof import("@/lib/trainingWidget")>(
    "@/lib/trainingWidget",
  );
const originalPlatform = Platform.OS;

beforeEach(() => {
  jest.clearAllMocks();
  mockNativeModule.mockReturnValue({});
});
afterEach(() => {
  Platform.OS = originalPlatform;
  jest.restoreAllMocks();
});

test("refreshes now and at the start of each of the next days", () => {
  const now = new Date(2026, 11, 31, 18, 30);

  const times = refreshTimes(now);

  expect(times[0]).toBe(now);
  expect(times[1]).toEqual(new Date(2027, 0, 1));
  expect(times[2]).toEqual(new Date(2027, 0, 2));
  expect(times).toHaveLength(15);
});

test("gives an iPhone the coming days too", () => {
  Platform.OS = "ios";

  showInWidgets(EMPTY_WIDGETS);

  expect(mockUpdateTimeline.mock.calls[0][0]).toHaveLength(15);
  expect(mockUpdateSnapshot).not.toHaveBeenCalled();
});

test("gives Android only the data", () => {
  Platform.OS = "android";

  showInWidgets(EMPTY_WIDGETS);

  expect(mockUpdateSnapshot).toHaveBeenCalledWith(EMPTY_TRAINING_WIDGET);
});

test.each(["ios", "android"])("gives the streak its own widget on %s", (os) => {
  Platform.OS = os;

  showInWidgets({ ...EMPTY_WIDGETS, streakWeeks: 6 });

  expect(mockUpdateStreak).toHaveBeenCalledWith({
    ...EMPTY_STREAK_WIDGET,
    streakWeeks: 6,
  });
});

test("does nothing in a build without the widget", () => {
  mockNativeModule.mockReturnValue(null);

  showInWidgets(EMPTY_WIDGETS);

  expect(mockUpdateTimeline).not.toHaveBeenCalled();
});

test("reports a failure without throwing", () => {
  Platform.OS = "ios";
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  mockUpdateTimeline.mockImplementationOnce(() => {
    throw new Error("no app group");
  });

  expect(() => showInWidgets(EMPTY_WIDGETS)).not.toThrow();
  expect(error).toHaveBeenCalled();
});
