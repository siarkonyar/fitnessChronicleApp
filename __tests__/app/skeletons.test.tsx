/**
 * Every screen's skeleton is the screen itself: nothing readable while the
 * first load runs, and the same layout once data of the same size arrives.
 */
import EditExercise from "@/app/(screens)/editExercise";
import LogExercise from "@/app/(screens)/logExercise";
import Settings from "@/app/(screens)/settings";
import Home from "@/app/(tabs)";
import CalendarScreen from "@/app/(tabs)/calendar";
import Profile from "@/app/(tabs)/profile";
import OfflineHome from "@/app/offline";
import UsageBar from "@/components/ai/UsageBar";
import {
  accentedElements,
  layoutOf,
  readableText,
  type RenderedTree,
} from "@/components/ui/__tests__/skeletonTestUtils";
import {
  SAMPLE_EXERCISE_LOGS,
  SAMPLE_LABELS,
} from "@/constants/skeletonSamples";
import { ActiveProgramProvider } from "@/context/ActiveProgramContext";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

/** Backend answers wait until a test lets them through. */
let mockAnswer: (value: unknown) => Promise<unknown>;
const mockLogs = jest.fn();
const mockMonth = jest.fn();
const mockAssignment = jest.fn();
const mockLastSession = jest.fn();
const mockHandleQueryError = jest.fn();
const mockUpdateUserSettings = jest.fn();
let mockParams: Record<string, string> = {};

jest.mock("@/lib/firebase/exercise", () => ({
  getExerciseLogByDate: (date: string) => mockAnswer(mockLogs(date)),
  getExerciseLogsByMonth: (month: string) => mockAnswer(mockMonth(month)),
  getExerciseLogById: () =>
    mockAnswer({
      ...jest.requireActual("@/constants/skeletonSamples")
        .SAMPLE_EXERCISE_LOGS[0],
      // Without a name the previous sessions stay away. They load after the
      // form, with a skeleton of their own.
      activity: "",
    }),
  getLatestExercisesByName: () =>
    mockAnswer(
      jest.requireActual("@/constants/skeletonSamples").SAMPLE_EXERCISE_LOGS,
    ),
  getAllExerciseNames: () => Promise.resolve([]),
}));
jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: () =>
    mockAnswer(jest.requireActual("@/constants/skeletonSamples").SAMPLE_LABELS),
  getLabelAsignmentByDate: (date: string) => mockAnswer(mockAssignment(date)),
  getAllLabelsFromMonth: () => mockAnswer([]),
  getPrevExercisesFromLabel: () => mockLastSession(),
}));
jest.mock("@/lib/firebase/program", () => ({
  getPrograms: () =>
    mockAnswer(
      jest.requireActual("@/constants/skeletonSamples").SAMPLE_PROGRAMS,
    ),
}));
jest.mock("@/lib/firebase/streaks", () => ({ getStreak: () => mockAnswer(0) }));
jest.mock("@/lib/firebase/user", () => ({
  getUserProfile: () =>
    mockAnswer(
      jest.requireActual("@/constants/skeletonSamples").SAMPLE_USER_PROFILE,
    ),
  getUserSettings: () =>
    mockAnswer({ activeProgramId: "skeleton-0", activeProgramDay: 0 }),
  updateUserSettings: (settings: unknown) => mockUpdateUserSettings(settings),
}));
jest.mock("@/lib/offlineStorage", () => ({
  getOfflineExercises: () =>
    mockAnswer(
      jest.requireActual("@/constants/skeletonSamples")
        .SAMPLE_OFFLINE_EXERCISES,
    ),
  getHapticsEnabled: () => Promise.resolve(true),
  getDefaultRepType: () => Promise.resolve(false),
  getDefaultMeasurement: () => Promise.resolve("kg"),
}));
jest.mock("@react-native-firebase/app", () => ({ getApp: jest.fn() }));
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));
jest.mock("@react-native-firebase/functions", () => ({
  getFunctions: jest.fn(),
  httpsCallable: () => () =>
    mockAnswer({
      data: {
        percentUsed: 40,
        resetsAt: "2026-10-14T00:00:00.000Z",
        tier: "free",
        activeUntil: null,
        billingPeriod: null,
      },
    }),
}));
jest.mock("@/lib/analytics/posthog", () => ({
  isPostHogCollectionEnabled: () => false,
}));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));
jest.mock("@/lib/analytics/consent", () => ({
  setAnalyticsConsent: jest.fn(),
}));

jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { uid: "user-1", displayName: "Ada", email: "ada@example.com" },
  }),
}));
jest.mock("@/context/ConnectivityContext", () => ({
  useConnectivity: () => ({ isOnline: true, refresh: jest.fn() }),
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleQueryError: mockHandleQueryError,
    handleMutationError: jest.fn(),
  }),
}));

// Native pieces without a test runtime. Sheets open on request only, so they
// are no part of a loading page.
jest.mock("@/components/ThemedBottomSheetModal", () => () => null);
jest.mock("@/components/modals/ShareDayModal", () => () => null);
jest.mock("@/components/modals/ProgramDetailsModal", () => () => null);
jest.mock("@gorhom/bottom-sheet", () => ({
  useBottomSheetModal: () => ({ dismissAll: jest.fn() }),
  BottomSheetView: () => null,
  BottomSheetScrollView: () => null,
  BottomSheetTextInput: () => null,
}));
jest.mock("react-native-reanimated", () => {
  const { View } = jest.requireActual("react-native");
  const transition: Record<string, unknown> = {};
  transition.easing = () => transition;
  transition.duration = () => transition;
  return {
    __esModule: true,
    default: { View },
    Easing: { out: () => undefined, cubic: undefined },
    FadeInUp: transition,
    SlideOutRight: transition,
    LinearTransition: transition,
  };
});
jest.mock("expo-linear-gradient", () => ({ LinearGradient: () => null }));
jest.mock("expo-haptics", () => ({ impactAsync: jest.fn() }));
jest.mock("expo-updates", () => ({ reloadAsync: jest.fn() }));
jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    router: { push: jest.fn(), replace: jest.fn(), setParams: jest.fn() },
    useLocalSearchParams: () => mockParams,
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
  };
});
jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: { clear: jest.fn() },
}));

let release: () => void;

/** Holds every backend answer from now on; returns what lets them through. */
function holdAnswers() {
  const gate = new Promise<void>((resolve) => (release = resolve));
  mockAnswer = (value) => gate.then(() => value);
}

/** Holds the last session alone, which loads after the page. */
function holdLastSession() {
  let finish: () => void = () => undefined;
  mockLastSession.mockReturnValue(
    new Promise((resolve) => (finish = () => resolve(SAMPLE_EXERCISE_LOGS))),
  );
  return () => finish();
}

const tree = () => screen.toJSON() as unknown as RenderedTree;
const settle = () =>
  act(async () => {
    release();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

const show = (page: React.ReactElement) =>
  render(page, { wrapper: queryWrapper(createTestQueryClient()) });

beforeEach(() => {
  holdAnswers();
  mockParams = { exerciseId: "log-1" };
  mockLogs.mockReturnValue(SAMPLE_EXERCISE_LOGS);
  mockMonth.mockReturnValue({ logs: [], uniqueDates: [] });
  mockAssignment.mockReturnValue(null);
});

afterEach(() => {
  jest.clearAllMocks();
});

const home = (
  <ActiveProgramProvider>
    <Home />
  </ActiveProgramProvider>
);

const PAGES: [string, React.ReactElement, string][] = [
  ["Home", home, "Log the work"],
  ["Calendar", <CalendarScreen key="calendar" />, "Exercise Log"],
  ["Profile", <Profile key="profile" />, "Ada"],
  ["Settings", <Settings key="settings" />, "Haptics"],
  ["Edit Exercise", <EditExercise key="edit" />, "Edit Exercise"],
  ["Offline home", <OfflineHome key="offline" />, "📱 Offline Mode"],
];

describe.each(PAGES)("%s", (_name, page, textOnceLoaded) => {
  test("shows only blocks during the first load", async () => {
    await show(page);

    expect(screen.getByLabelText("Loading")).toBeTruthy();
    expect(readableText(tree())).toEqual([]);
    expect(accentedElements(tree())).toEqual([]);
  });

  test("loads into the layout its skeleton had", async () => {
    await show(page);
    const skeleton = layoutOf(tree());

    await settle();

    expect(readableText(tree())).toContain(textOnceLoaded);
    expect(layoutOf(tree())).toEqual(skeleton);
  });
});

const hidden = { includeHiddenElements: true };
// The calendar library hides its arrows from screen readers by itself, and
// starts their names with the test ID it was given: none.
const nextMonthArrow = () =>
  screen.getByTestId("undefined.header.rightArrow", hidden);

test("covers only the previous sessions on Log Exercise", async () => {
  mockParams = { copyActivity: "squat" };
  await show(<LogExercise />);

  expect(screen.getByText("Log Exercise")).toBeTruthy();
  expect(screen.queryByText("Previous sessions")).toBeNull();
  expect(screen.getByText("Previous sessions", hidden)).toBeTruthy();

  await settle();
  expect(screen.getByText("Previous sessions")).toBeTruthy();
});

test("covers only the last session once Home knows today's label", async () => {
  mockAssignment.mockReturnValue(SAMPLE_LABELS[0]);
  const gate = holdLastSession();
  await show(home);
  await settle();

  expect(screen.getByText("Log the work")).toBeTruthy();
  expect(screen.queryByText("Last Session")).toBeNull();
  expect(screen.getByText("Last Session", hidden)).toBeTruthy();

  await act(async () => gate());
  expect(await screen.findByText("Last Session")).toBeTruthy();
});

test("holds the usage bar's place until the first figure", async () => {
  const view = await show(<UsageBar percentUsed={null} isLoading />);
  const skeleton = layoutOf(tree());
  expect(readableText(tree())).toEqual([]);
  expect(accentedElements(tree())).toEqual([]);

  await view.rerender(<UsageBar percentUsed={10} isLoading={false} />);
  expect(readableText(tree()).join("")).toBe("10%");
  expect(layoutOf(tree())).toEqual(skeleton);

  await view.rerender(<UsageBar percentUsed={null} isLoading={false} />);
  expect(tree()).toBeNull();
});

test("covers only the day grid when the calendar changes month", async () => {
  await show(<CalendarScreen />);
  await settle();
  holdAnswers();

  await fireEvent.press(nextMonthArrow());

  expect(screen.getByText("Exercise Log")).toBeTruthy();
  expect(screen.queryByText("15")).toBeNull();
  expect(screen.getByText("15", hidden)).toBeTruthy();

  // The next month can be reached without waiting for this one.
  await fireEvent.press(nextMonthArrow());
  await settle();
  expect(screen.getByText("15")).toBeTruthy();
  expect(mockMonth).toHaveBeenCalledTimes(3);
});

test("covers only the day's section when another day is picked", async () => {
  await show(<CalendarScreen />);
  await settle();
  holdAnswers();
  const otherDay = new Date().getDate() === 15 ? "16" : "15";

  await fireEvent.press(screen.getByText(otherDay));

  expect(screen.queryByText("Exercise Log")).toBeNull();
  expect(screen.getByText(otherDay)).toBeTruthy();
});

test("shows the page, not a skeleton, when a load fails", async () => {
  mockAnswer = () => Promise.reject(new Error("unavailable"));
  await show(home);
  await settle();

  expect(screen.queryByLabelText("Loading")).toBeNull();
  expect(screen.getByText("Log the work")).toBeTruthy();
  expect(mockHandleQueryError).toHaveBeenCalled();
});

test("keeps the page while cached data refreshes", async () => {
  const client = createTestQueryClient();
  await render(home, { wrapper: queryWrapper(client) });
  await settle();
  holdAnswers();

  await act(async () => {
    void client.invalidateQueries();
  });

  expect(screen.queryByLabelText("Loading")).toBeNull();
  expect(screen.getByText("Log the work")).toBeTruthy();
});

test("never saves sample data", async () => {
  await show(home);
  await fireEvent.press(screen.getByText("Tap to change", hidden));
  await show(<EditExercise />);

  expect(mockUpdateUserSettings).not.toHaveBeenCalled();
});
