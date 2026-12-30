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
  collapsibleElements,
  layoutOf,
  readableText,
  type RenderedTree,
} from "@/components/ui/__tests__/skeletonTestUtils";
import {
  SAMPLE_EXERCISE_LOGS,
  SAMPLE_LABELS,
} from "@/constants/skeletonSamples";
import { setMeasuredHeight } from "@/components/ui/__tests__/measureMock";
import { ActiveProgramProvider } from "@/context/ActiveProgramContext";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import React from "react";
import { AccessibilityInfo } from "react-native";

/** Backend answers, by request name, wait until a test lets them through. */
let mockAnswer: (name: string, value: unknown) => Promise<unknown>;
const mockLogs = jest.fn();
const mockMonth = jest.fn();
const mockAssignment = jest.fn();
const mockLastSession = jest.fn();
const mockHandleQueryError = jest.fn();
const mockUpdateUserSettings = jest.fn();
let mockParams: Record<string, string> = {};
const mockNavigation = { isFocused: () => true };

// jest-expo has every native module, but draws nothing for the system's switch.
jest.mock("@/components/exercise/UnitToggle", () =>
  jest.requireActual("@/components/exercise/UnitPill"),
);
jest.mock("@/lib/firebase/exercise", () => ({
  getExerciseLogByDate: (date: string) => mockAnswer("logs", mockLogs(date)),
  getExerciseLogsByMonth: (month: string) =>
    mockAnswer("month", mockMonth(month)),
  getExerciseLogById: () =>
    mockAnswer("exercise", {
      ...jest.requireActual("@/constants/skeletonSamples")
        .SAMPLE_EXERCISE_LOGS[0],
      // Without a name the previous sessions stay away. They load after the
      // form, with a skeleton of their own.
      activity: "",
    }),
  getLatestExercisesByName: () =>
    mockAnswer(
      "previous",
      jest.requireActual("@/constants/skeletonSamples").SAMPLE_EXERCISE_LOGS,
    ),
  getAllExerciseNames: () => Promise.resolve([]),
}));
jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: () =>
    mockAnswer(
      "labels",
      jest.requireActual("@/constants/skeletonSamples").SAMPLE_LABELS,
    ),
  getLabelAsignmentByDate: (date: string) =>
    mockAnswer("label", mockAssignment(date)),
  getAllLabelsFromMonth: () => mockAnswer("monthLabels", []),
  getPrevExercisesFromLabel: () => mockLastSession(),
}));
jest.mock("@/lib/firebase/program", () => ({
  getPrograms: () =>
    mockAnswer(
      "programs",
      jest.requireActual("@/constants/skeletonSamples").SAMPLE_PROGRAMS,
    ),
}));
jest.mock("@/lib/firebase/streaks", () => ({
  getStreak: () => mockAnswer("streak", 0),
}));
jest.mock("@/lib/firebase/user", () => ({
  getUserProfile: () =>
    mockAnswer(
      "profile",
      jest.requireActual("@/constants/skeletonSamples").SAMPLE_USER_PROFILE,
    ),
  getUserSettings: () =>
    mockAnswer("settings", {
      activeProgramId: "skeleton-0",
      activeProgramDay: 0,
    }),
  updateUserSettings: (settings: unknown) => mockUpdateUserSettings(settings),
}));
jest.mock("@/lib/offlineStorage", () => ({
  getOfflineExercises: () =>
    mockAnswer(
      "offline",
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
    mockAnswer("usage", {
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
jest.mock("react-native-reanimated", () =>
  jest.requireActual("@/components/ui/__tests__/reanimatedMock"),
);
jest.mock("expo-linear-gradient", () => ({ LinearGradient: () => null }));
jest.mock("expo-screen-capture", () => ({
  addScreenshotListener: () => ({ remove: jest.fn() }),
}));
jest.mock("expo-haptics", () => ({ impactAsync: jest.fn() }));
jest.mock("expo-updates", () => ({ reloadAsync: jest.fn() }));
jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    router: { push: jest.fn(), replace: jest.fn(), setParams: jest.fn() },
    useLocalSearchParams: () => mockParams,
    useScrollToTop: jest.fn(),
    usePreventRemove: jest.fn(),
    useNavigation: () => mockNavigation,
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

/** Holds every backend answer from now on, or only the named one. */
function holdAnswers(only?: string) {
  const gate = new Promise<void>((resolve) => (release = resolve));
  mockAnswer = (name, value) =>
    !only || only === name ? gate.then(() => value) : Promise.resolve(value);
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
/** Time for every answer that is not held to arrive and render. */
const pause = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
const settle = () => {
  release();
  return pause();
};

const show = (page: React.ReactElement) =>
  render(page, { wrapper: queryWrapper(createTestQueryClient()) });

beforeEach(() => {
  setMeasuredHeight(103);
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

const profile = (
  <ActiveProgramProvider>
    <Profile />
  </ActiveProgramProvider>
);

// Create and Edit program are not here: they load nothing before they show.
const PAGES: [string, React.ReactElement, string][] = [
  ["Home", home, "Log the work"],
  ["Calendar", <CalendarScreen key="calendar" />, "Exercise Log"],
  ["Profile", profile, "Ada"],
  ["Settings", <Settings key="settings" />, "Haptics"],
  ["Edit Exercise", <EditExercise key="edit" />, "Edit exercise"],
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

  test("has no part that shrinks when another one resizes", async () => {
    await show(page);
    expect(collapsibleElements(tree())).toEqual([]);

    await settle();

    expect(collapsibleElements(tree())).toEqual([]);
  });
});

test.each([
  [
    "Home",
    home,
    "Log the work",
    ["logs", "streak", "label", "settings", "programs"],
  ],
  [
    "Calendar",
    <CalendarScreen key="calendar" />,
    "Exercise Log",
    ["month", "monthLabels", "labels", "logs", "label"],
  ],
  [
    "Profile",
    profile,
    "Ada",
    ["profile", "streak", "labels", "programs", "settings"],
  ],
  ["Settings", <Settings key="settings" />, "Haptics", ["profile", "settings"]],
])(
  "%s waits for each request it needs",
  async (_name, page, text, requests) => {
    for (const request of requests) {
      holdAnswers(request);
      const view = await show(page);
      await pause();
      expect([request, screen.queryByText(text)]).toEqual([request, null]);

      await settle();
      expect(screen.getByText(text)).toBeTruthy();
      await view.unmount();
    }
  },
);

test.each([
  ["Profile", profile, "Ada"],
  ["Settings", <Settings key="settings" />, "Haptics"],
])("%s does not wait for the plan", async (_name, page, text) => {
  holdAnswers("usage");
  await show(page);
  await pause();

  expect(screen.getByText(text)).toBeTruthy();
  expect(screen.queryByText("FREE")).toBeNull();
});

const hidden = { includeHiddenElements: true };
// The calendar library hides its arrows from screen readers by itself, and
// starts their names with the test ID it was given: none.
const nextMonthArrow = () =>
  screen.getByTestId("undefined.header.rightArrow", hidden);

test("covers only the previous sessions on Log Exercise", async () => {
  mockParams = { copyActivity: "squat" };
  await show(<LogExercise />);

  expect(screen.getByText("Sets")).toBeTruthy();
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

test("announces a month change to screen readers", async () => {
  const announce = jest.mocked(AccessibilityInfo.announceForAccessibility);
  announce.mockClear();
  // The calendar library announces the new month's name by itself.
  const loadingAnnouncements = () =>
    announce.mock.calls.filter(([message]) => message === "Loading").length;
  await show(<CalendarScreen />);
  await settle();
  expect(loadingAnnouncements()).toBe(1);
  holdAnswers();

  await fireEvent.press(nextMonthArrow());

  expect(loadingAnnouncements()).toBe(2);
});

test("scrolls to the programs where they are once loaded", async () => {
  mockParams = { scrollTo: "programs" };
  await show(profile);
  const marker = () => screen.getByTestId("programs-start", hidden);
  const layoutAt = (y: number) => ({ nativeEvent: { layout: { y } } });

  await fireEvent(marker(), "layout", layoutAt(300));
  await settle();
  // The skeleton's position is not used, so the request is still open.
  expect(router.setParams).not.toHaveBeenCalled();

  await fireEvent(marker(), "layout", layoutAt(900));
  expect(router.setParams).toHaveBeenCalledWith({ scrollTo: "" });
});

test("keeps sample data out of the cache and unreachable", async () => {
  const client = createTestQueryClient();
  await render(home, { wrapper: queryWrapper(client) });

  const cached = client
    .getQueryCache()
    .getAll()
    .map((query) => query.state.data);
  expect(cached.length).toBeGreaterThan(0);
  expect(cached.every((data) => data === undefined)).toBe(true);

  // Every control is switched off, for hardware keyboards as well as touches.
  const controls = screen.root!.queryAll(
    (element) => element.props.accessibilityState?.disabled !== undefined,
  );
  expect(controls.length).toBeGreaterThan(0);
  expect(
    controls.filter((element) => !element.props.accessibilityState.disabled),
  ).toEqual([]);
  expect(mockUpdateUserSettings).not.toHaveBeenCalled();
});
