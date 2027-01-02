import {
  createTestQueryClient,
  queryWrapper,
} from "@/hooks/__tests__/queryWrapper";
import { useProgramWidget } from "@/hooks/useProgramWidget";
import { getPrograms } from "@/lib/firebase/program";
import { showInProgramWidget } from "@/lib/trainingWidget";
import { EMPTY_PROGRAM_WIDGET } from "@/widgets/programTypes";
import { renderHook, waitFor } from "@testing-library/react-native";

let mockUser: { uid: string } | null = { uid: "u1" };

jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: mockUser }),
}));
jest.mock("@/hooks/useColorScheme", () => ({ useColorScheme: () => "light" }));
jest.mock("@/hooks/usePendingExercises", () => ({
  usePendingExercises: () => [],
}));
jest.mock("@/lib/trainingWidget", () => ({ showInProgramWidget: jest.fn() }));
jest.mock("@/lib/dateUtils", () => ({
  ...jest.requireActual("@/lib/dateUtils"),
  getTodayString: () => "2026-12-31",
}));
jest.mock("@/lib/firebase/exercise", () => ({
  getExerciseLogsByMonth: jest.fn(async () => ({ logs: [], uniqueDates: [] })),
}));
jest.mock("@/lib/firebase/label", () => ({
  getAllLabels: jest.fn(async () => []),
  getAllLabelsFromMonth: jest.fn(async () => []),
}));
jest.mock("@/lib/firebase/user", () => ({
  getUserSettings: jest.fn(async () => ({
    measure: "kg",
    activeProgramId: "p",
    activeProgramDay: 0,
    activeProgramDayDate: "2026-12-31",
  })),
}));
jest.mock("@/lib/firebase/program", () => ({
  getPrograms: jest.fn(async () => [
    { id: "p", name: "Full Body", days: [{ isRestDay: false, exercises: [] }] },
  ]),
}));

const show = jest.mocked(showInProgramWidget);
const renderWidget = () =>
  renderHook(() => useProgramWidget(), {
    wrapper: queryWrapper(createTestQueryClient()),
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockUser = { uid: "u1" };
});

test("sends the followed program once everything is read", async () => {
  await renderWidget();

  await waitFor(() => expect(show).toHaveBeenCalledTimes(1));
  expect(show.mock.calls[0][0].days["2026-12-31"]).toMatchObject({
    kind: "program",
    program: "Full Body",
  });
});

test("empties the widget when nobody is signed in", async () => {
  mockUser = null;

  await renderWidget();

  await waitFor(() => expect(show).toHaveBeenCalledWith(EMPTY_PROGRAM_WIDGET));
  expect(getPrograms).not.toHaveBeenCalled();
});
