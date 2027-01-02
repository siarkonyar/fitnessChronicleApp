import { EMPTY_WIDGET } from "@/widgets/types";

const mockUpdateTimeline = jest.fn();
const mockUpdateSnapshot = jest.fn();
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
jest.mock("@/widgets/TrainingWidgetSmallAndroid", () => ({
  __esModule: true,
  default: mockWidget,
}));

jest.mock("@/widgets/MonthWidgetIos", () => ({
  __esModule: true,
  default: mockWidget,
}));
jest.mock("@/widgets/MonthWidgetAndroid", () => ({
  __esModule: true,
  default: mockWidget,
}));

const { Platform } = jest.requireActual("react-native");
const { refreshTimes, showInWidget } =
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
  expect(times).toHaveLength(7);
});

test("gives an iPhone the coming days too", () => {
  Platform.OS = "ios";

  showInWidget(EMPTY_WIDGET);

  expect(mockUpdateTimeline).toHaveBeenCalledTimes(2);
  expect(mockUpdateTimeline.mock.calls[0][0]).toHaveLength(7);
  expect(mockUpdateTimeline.mock.calls[1][0]).toHaveLength(7);
  expect(mockUpdateSnapshot).not.toHaveBeenCalled();
});

test("gives every Android widget only the data", () => {
  Platform.OS = "android";

  showInWidget(EMPTY_WIDGET);

  expect(mockUpdateSnapshot.mock.calls).toEqual(Array(3).fill([EMPTY_WIDGET]));
});

test("does nothing in a build without the widget", () => {
  mockNativeModule.mockReturnValue(null);

  showInWidget(EMPTY_WIDGET);

  expect(mockUpdateTimeline).not.toHaveBeenCalled();
});

test("reports a failure without throwing", () => {
  Platform.OS = "ios";
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  mockUpdateTimeline.mockImplementationOnce(() => {
    throw new Error("no app group");
  });

  expect(() => showInWidget(EMPTY_WIDGET)).not.toThrow();
  expect(error).toHaveBeenCalled();
});
