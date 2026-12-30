import { applyProgramDayLabel } from "../programDayLabel";

const mockAssign = jest.fn();
const mockUnassign = jest.fn();
const mockGetCurrent = jest.fn();
const mockGetLabels = jest.fn();

jest.mock("@/lib/firebase/label", () => ({
  asignLabelToDay: (day: unknown) => mockAssign(day),
  deleteAssignment: (date: string) => mockUnassign(date),
  getAllLabels: () => mockGetLabels(),
  getLabelAsignmentByDate: (date: string) => mockGetCurrent(date),
}));
// types/types.ts reads firestore.Timestamp at import time.
jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));

const DATE = "2026-06-10";
const push = { id: "push", label: "P", description: "Push" };
const cardio = { id: "cardio", label: "C", description: "Cardio" };
const pushDay = { isRestDay: false, label: { label: "P", description: " push" } };
const restDay = { isRestDay: true };

beforeEach(() => {
  jest.clearAllMocks();
  mockGetLabels.mockResolvedValue([push, cardio]);
  mockGetCurrent.mockResolvedValue(null);
});

test("assigns the user's own label of the program day", async () => {
  await applyProgramDayLabel({ date: DATE, day: pushDay });

  expect(mockAssign).toHaveBeenCalledWith({ date: DATE, labelId: "push" });
  expect(mockUnassign).not.toHaveBeenCalled();
});

test("a rest day removes the label that came from the program", async () => {
  mockGetCurrent.mockResolvedValue(push);

  await applyProgramDayLabel({ date: DATE, day: restDay, previousDays: [pushDay, restDay] });

  expect(mockUnassign).toHaveBeenCalledWith(DATE);
  expect(mockAssign).not.toHaveBeenCalled();
});

test.each([
  ["a label the program does not use", cardio, [pushDay]],
  ["a label when the day changed by itself", push, undefined],
  ["a date without a label", null, [pushDay]],
])("a rest day leaves %s alone", async (_name, current, previousDays) => {
  mockGetCurrent.mockResolvedValue(current);

  await applyProgramDayLabel({ date: DATE, day: restDay, previousDays });

  expect(mockUnassign).not.toHaveBeenCalled();
  expect(mockAssign).not.toHaveBeenCalled();
});

test("does not assign a label the user has deleted", async () => {
  mockGetLabels.mockResolvedValue([cardio]);

  await applyProgramDayLabel({ date: DATE, day: pushDay });

  expect(mockAssign).not.toHaveBeenCalled();
});
