/** Deleting a program: asks first, then deletes, records and refreshes. */
import { queryKeys } from "@/constants/QueryKeys";
import { useDeleteProgram } from "@/hooks/useDeleteProgram";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { Alert, type AlertButton } from "react-native";
import { createTestQueryClient, queryWrapper } from "./queryWrapper";

const mockDeleteProgram = jest.fn();
const mockLogEvent = jest.fn();
const mockHandleMutationError = jest.fn();

jest.mock("@/lib/firebase/program", () => ({
  deleteProgram: (...args: unknown[]) => mockDeleteProgram(...args),
}));
jest.mock("@/lib/analytics/client", () => ({
  logEvent: (...args: unknown[]) => mockLogEvent(...args),
}));
jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({
    handleMutationError: mockHandleMutationError,
  }),
}));

const alert = jest.spyOn(Alert, "alert");

async function setUp() {
  const client = createTestQueryClient();
  const invalidate = jest.spyOn(client, "invalidateQueries");
  const onDeleted = jest.fn();
  const { result, unmount } = await renderHook(() => useDeleteProgram(onDeleted), {
    wrapper: queryWrapper(client),
  });
  return { result, unmount, invalidate, onDeleted };
}

const answer = (text: string) =>
  act(async () => {
    const buttons: AlertButton[] = alert.mock.lastCall?.[2] ?? [];
    buttons.find((button) => button.text === text)?.onPress?.();
  });

beforeEach(() => {
  jest.clearAllMocks();
  alert.mockImplementation(() => undefined);
  mockDeleteProgram.mockResolvedValue(undefined);
});

test("asks before it deletes", async () => {
  const { result, onDeleted } = await setUp();

  await act(async () => result.current.askToDelete("ppl"));

  expect(alert).toHaveBeenCalledWith(
    "Delete Program",
    "Are you sure you want to delete this program?",
    [
      expect.objectContaining({ text: "Cancel", style: "cancel" }),
      expect.objectContaining({ text: "Delete", style: "destructive" }),
    ],
  );
  await answer("Cancel");
  expect(mockDeleteProgram).not.toHaveBeenCalled();
  expect(onDeleted).not.toHaveBeenCalled();
});

test("deletes, records it, refreshes the programs and tells the caller", async () => {
  const { result, invalidate, onDeleted } = await setUp();

  await act(async () => result.current.askToDelete("ppl"));
  await answer("Delete");

  await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
  expect(mockDeleteProgram).toHaveBeenCalledWith("ppl");
  expect(mockLogEvent).toHaveBeenCalledWith("program_deleted", {});
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.programs.all });
});

test("says while it is deleting", async () => {
  let finish: () => void = () => undefined;
  mockDeleteProgram.mockReturnValue(
    new Promise<void>((resolve) => (finish = resolve)),
  );
  const { result } = await setUp();
  expect(result.current.isDeleting).toBe(false);

  await act(async () => result.current.askToDelete("ppl"));
  await answer("Delete");
  await waitFor(() => expect(result.current.isDeleting).toBe(true));

  await act(async () => finish());
  await waitFor(() => expect(result.current.isDeleting).toBe(false));
});

test("does not call back once the screen is gone, but finishes the rest", async () => {
  let finish: () => void = () => undefined;
  mockDeleteProgram.mockReturnValue(
    new Promise<void>((resolve) => (finish = resolve)),
  );
  const { result, unmount, invalidate, onDeleted } = await setUp();
  await act(async () => result.current.askToDelete("ppl"));
  await answer("Delete");
  await waitFor(() => expect(mockDeleteProgram).toHaveBeenCalled());

  await unmount();
  await act(async () => finish());

  await waitFor(() =>
    expect(mockLogEvent).toHaveBeenCalledWith("program_deleted", {}),
  );
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.programs.all });
  expect(onDeleted).not.toHaveBeenCalled();
});

test("reports a failure and does not tell the caller it is gone", async () => {
  const failure = new Error("Program not found.");
  mockDeleteProgram.mockRejectedValue(failure);
  const { result, invalidate, onDeleted } = await setUp();

  await act(async () => result.current.askToDelete("ppl"));
  await answer("Delete");

  await waitFor(() =>
    expect(mockHandleMutationError).toHaveBeenCalledWith(failure),
  );
  expect(mockLogEvent).not.toHaveBeenCalled();
  expect(invalidate).not.toHaveBeenCalled();
  expect(onDeleted).not.toHaveBeenCalled();
});
