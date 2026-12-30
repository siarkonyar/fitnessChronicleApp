/** Each tab's page starts below its glass header, and scrolls behind it. */
import AIScreen from "@/app/(tabs)/ai/index";
import CalendarScreen from "@/app/(tabs)/calendar/index";
import Home from "@/app/(tabs)/index";
import Profile from "@/app/(tabs)/profile/index";
import { setMeasuredHeight } from "@/components/ui/__tests__/measureMock";
import { Colors } from "@/constants/Colors";
import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router, useScrollToTop } from "expo-router";
import React from "react";
import { Platform, ScrollView, StyleSheet } from "react-native";

const mockClearChat = jest.fn();
const mockKeepInView = jest.fn();
const mockExerciseLog = jest.fn();
const mockShareButton = jest.fn();
let mockChat: Record<string, unknown>;
let mockParams: Record<string, string>;

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 47, bottom: 83, left: 0, right: 0 }),
}));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), setParams: jest.fn() },
  useLocalSearchParams: () => mockParams,
  useScrollToTop: jest.fn(),
}));
jest.mock("expo-linear-gradient", () => ({ LinearGradient: () => null }));

// What the pages show below their headers has its own tests.
jest.mock("@/components/ChooseProgram", () => () => null);
jest.mock("@/components/ChooseProgramDay", () => () => null);
jest.mock("@/components/cards/TodayLabelCard", () => () => null);
jest.mock("@/components/display/StreakDisplay", () => () => null);
jest.mock("@/components/display/ProfileHeader", () => () => null);
jest.mock("@/components/exercise/ExerciseCard", () => () => null);
jest.mock("@/components/lists/ProgramList", () => () => null);
jest.mock("@/components/lists/UserLabelList", () => () => null);
jest.mock("@/components/modals/ShareDayModal", () => () => null);
jest.mock("@/components/ShareWorkoutButton", () => (props: object) => {
  mockShareButton(props);
  return null;
});
jest.mock("@/components/calendar/ExerciseLogByDate", () => (props: object) => {
  mockExerciseLog(props);
  return null;
});
jest.mock("react-native-calendars", () => ({ Calendar: () => null }));
jest.mock("@/components/ai/ChatBubble", () => () => null);
jest.mock("@/components/ai/ChatComposer", () => () => null);
jest.mock("@/components/ai/CoachDisclaimer", () => () => null);
jest.mock("@/components/ai/CoachProgressBubble", () => () => null);
jest.mock("@/components/ai/ProgramProposalCard", () => () => null);
jest.mock("@/components/ai/SuggestionPills", () => () => null);

jest.mock("@/hooks/useFirstLoad", () => ({ useFirstLoad: () => false }));
jest.mock("@/hooks/useKeepInView", () => ({
  useKeepInView: (_ref: unknown, options: object) => {
    mockKeepInView(options);
    return { keep: jest.fn(), onLayout: jest.fn() };
  },
}));
jest.mock("@/hooks/usePendingExercises", () => ({
  usePendingExercises: () => [],
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleQueryError: jest.fn(),
    handleMutationError: jest.fn(),
  }),
}));
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: { uid: "user-1" } }),
}));
jest.mock("@/context/ActiveProgramContext", () => ({
  useActiveProgramContext: () => ({
    activeProgram: null,
    programDay: 0,
    isLoading: false,
    selectProgram: jest.fn(),
  }),
}));
jest.mock("@/context/ChatContext", () => ({ useChatContext: () => mockChat }));
jest.mock("@/lib/analytics/client", () => ({ logEvent: jest.fn() }));
jest.mock("@/lib/firebase/exercise", () => ({
  getExerciseLogByDate: () =>
    Promise.resolve(
      jest.requireActual("@/constants/skeletonSamples").SAMPLE_EXERCISE_LOGS,
    ),
  getExerciseLogsByMonth: () => Promise.resolve({ logs: [], uniqueDates: [] }),
}));
jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: () => Promise.resolve([]),
  getAllLabelsFromMonth: () => Promise.resolve([]),
}));
jest.mock("@/lib/firebase/program", () => ({}));
jest.mock("@/lib/firebase/streaks", () => ({}));
jest.mock("@/lib/firebase/user", () => ({}));
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));

const show = async (page: React.ReactElement) => {
  const view = await render(page, {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  // Time for the mocked answers to arrive and render.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  return view;
};

const scrollView = () =>
  screen.root!.queryAll((element) => element.type === "RCTScrollView")[0];
const topRoom = () =>
  StyleSheet.flatten(scrollView().props.contentContainerStyle).paddingTop;

/** Unlike any height that could be worked out from the header's rows. */
const HEADER = 133;

const PAGES: [string, React.ReactElement, number, number][] = [
  // name, page, room below the header, end covered on iOS
  ["Home", <Home key="home" />, 20, 83],
  ["Coach", <AIScreen key="coach" />, 20, 0],
  ["Calendar", <CalendarScreen key="calendar" />, 16, 83],
  ["Profile", <Profile key="profile" />, 16, 83],
];

beforeEach(() => {
  // One pixel of the header is above the page.
  setMeasuredHeight(HEADER + 1);
  mockParams = {};
  mockChat = {
    messages: [],
    sendMessage: jest.fn(),
    clearChat: mockClearChat,
    isSending: false,
    progress: null,
    percentUsed: 37,
    isUsageLoading: false,
    sendError: null,
    isQuotaExhausted: false,
  };
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

describe.each(PAGES)("%s", (name, page, room, bottom) => {
  test("starts below the header from the first frame, on iOS", async () => {
    await show(page);

    expect(topRoom()).toBe(HEADER + room);
    expect(scrollView().props).toMatchObject({
      contentInsetAdjustmentBehavior: "never",
      contentInset: { bottom },
      automaticallyAdjustsScrollIndicatorInsets: false,
      scrollIndicatorInsets: { top: HEADER, bottom },
    });
  });

  test("adds no insets on Android", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    await show(page);

    expect(topRoom()).toBe(HEADER + room);
    expect(scrollView().props.contentInset).toBeUndefined();
    expect(scrollView().props.contentInsetAdjustmentBehavior).toBeUndefined();
  });

  test("follows a header that changes its size later", async () => {
    await show(page);
    setMeasuredHeight(201);

    await fireEvent(screen.getByTestId("glass-header"), "layout", {
      nativeEvent: { layout: { x: 0, y: -1, width: 390, height: 201 } },
    });

    expect(topRoom()).toBe(200 + room);
  });

  test("shows the refresh spinner below the header", async () => {
    await show(page);
    const { refreshControl } = scrollView().props;

    // The coach has nothing to refresh.
    if (name === "Coach") expect(refreshControl).toBeUndefined();
    else expect(refreshControl.props.progressViewOffset).toBe(HEADER);
  });

  test("returns to the top when its tab is tapped again", async () => {
    await show(page);

    const scrollTo = jest.spyOn(ScrollView.prototype as never, "scrollTo");

    // What the tab bar does with the ref it was given.
    const scrollable = jest.mocked(useScrollToTop).mock.lastCall![0].current;
    if (scrollable && "scrollToTop" in scrollable) scrollable.scrollToTop();
    else expect(scrollable).toBeInstanceOf(ScrollView);

    expect(scrollTo).toHaveBeenCalledTimes(name === "Coach" ? 1 : 0);
  });
});

test("the coach's page moves up when there is no usage to show", async () => {
  mockChat = { ...mockChat, percentUsed: null, isUsageLoading: true };
  const view = await show(<AIScreen />);
  expect(topRoom()).toBe(HEADER + 20);

  mockChat = { ...mockChat, isUsageLoading: false };
  setMeasuredHeight(HEADER + 1 - 24);
  await view.rerender(<AIScreen />);

  expect(topRoom()).toBe(HEADER - 24 + 20);
});

test("the coach's header holds the usage", async () => {
  await show(<AIScreen />);

  expect(screen.getByText("37%").props.className).toContain("text-[13px]");
  expect(screen.getByText("37%").props.className).toContain("font-sans");
  expect(screen.getByRole("header", { name: "Hercule AI" })).toBeTruthy();
});

test("clears the chat with a 44 px button, but not during a reply", async () => {
  const view = await show(<AIScreen />);
  const button = () => screen.getByRole("button", { name: "Clear chat" });

  expect(button().props.className).toContain("h-[44px] w-[44px]");
  await fireEvent.press(button());
  expect(mockClearChat).toHaveBeenCalledTimes(1);

  mockChat = { ...mockChat, isSending: true };
  await view.rerender(<AIScreen />);
  expect(button()).toBeDisabled();
});

test("Home's date is muted, below its title", async () => {
  await show(<Home />);

  expect(screen.getByRole("header", { name: "Hercule" })).toBeTruthy();
  const date = screen.getByText(/^\w+day, \w+ \d+$/);
  expect(StyleSheet.flatten(date.props.style).color).toBe(
    Colors.light.mutedText,
  );
});

test("the share bubble knows what the header covers", async () => {
  await show(<Home />);
  expect(mockShareButton).toHaveBeenLastCalledWith(
    expect.objectContaining({ coveredTop: HEADER }),
  );

  await show(<CalendarScreen />);
  expect(mockExerciseLog).toHaveBeenLastCalledWith(
    expect.objectContaining({ coveredTop: HEADER }),
  );
});

describe("Profile", () => {
  test("keeps an edited label clear of the header", async () => {
    await show(<Profile />);

    expect(mockKeepInView).toHaveBeenLastCalledWith({
      topInset: HEADER,
      bottomInset: 83,
      isKeyboardOver: true,
    });
  });

  test.each([
    [700, 700 - HEADER],
    [60, 0],
  ])("puts programs at %d just below the header", async (y, scrolledTo) => {
    mockParams = { scrollTo: "programs" };
    const scrollTo = jest.spyOn(ScrollView.prototype as never, "scrollTo");
    await show(<Profile />);

    await fireEvent(screen.getByTestId("programs-start"), "layout", {
      nativeEvent: { layout: { x: 0, y, width: 390, height: 0 } },
    });

    expect(scrollTo).toHaveBeenCalledWith({ y: scrolledTo, animated: true });
    expect(router.setParams).toHaveBeenCalledWith({ scrollTo: "" });
  });
});
