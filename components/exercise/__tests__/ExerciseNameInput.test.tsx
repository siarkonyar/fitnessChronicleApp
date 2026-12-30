/** ExerciseNameInput suggestions: derived from the typed text, opened and closed by the user. */
import { createTestQueryClient, queryWrapper } from "@/hooks/__tests__/queryWrapper";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React, { useState } from "react";
import ExerciseNameInput from "../ExerciseNameInput";

const mockGetAllExerciseNames = jest.fn();
const mockDeleteExerciseName = jest.fn();

jest.mock("@/lib/firebase/exercise", () => ({
  getAllExerciseNames: () => mockGetAllExerciseNames(),
  deleteExerciseName: (name: string) => mockDeleteExerciseName(name),
}));

jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));

jest.mock("@/hooks/useServerErrorHandler", () => ({
  useServerErrorHandler: () => ({ handleMutationError: jest.fn() }),
}));

// The real icons load their fonts asynchronously, which only adds act() noise.
jest.mock("@expo/vector-icons", () => ({
  Feather: () => null,
  FontAwesome6: () => null,
}));
jest.mock("@expo/vector-icons/MaterialIcons", () => () => null);

/** The parent owns the title, as every screen using the field does. */
function NameField() {
  const [title, setTitle] = useState("");
  return <ExerciseNameInput title={title} setTitle={setTitle} />;
}

async function renderField() {
  await render(<NameField />, { wrapper: queryWrapper(createTestQueryClient()) });
  const input = screen.getByPlaceholderText("Exercise name");
  await fireEvent(input, "focus");
  return input;
}

beforeEach(() => {
  mockGetAllExerciseNames.mockResolvedValue([{ id: "n1", name: "arnold raise" }]);
  mockDeleteExerciseName.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.clearAllMocks();
});

test("suggests saved and built-in names that match what was typed", async () => {
  const input = await renderField();

  await fireEvent.changeText(input, "arnold");

  expect(await screen.findByText("Arnold Raise")).toBeTruthy();
  expect(screen.getByText("Arnold Press")).toBeTruthy();
});

test("shows no suggestions while the field is empty", async () => {
  await renderField();

  await screen.findByPlaceholderText("Exercise name");

  expect(screen.queryByText("Arnold Press")).toBeNull();
});

test("keeps the list closed after a suggestion is picked", async () => {
  const input = await renderField();
  await fireEvent.changeText(input, "arnold");
  await screen.findByText("Arnold Raise");

  await fireEvent.press(screen.getByText("Arnold Press"));

  expect(screen.getByDisplayValue("Arnold Press")).toBeTruthy();
  expect(screen.queryByText("Arnold Press")).toBeNull();
  expect(screen.queryByText("Arnold Raise")).toBeNull();
});

test("hides a deleted saved name straight away", async () => {
  const input = await renderField();
  await fireEvent.changeText(input, "arnold");
  await screen.findByText("Arnold Raise");

  await fireEvent.press(
    screen.getByRole("button", { name: "Remove from my exercises" }),
  );

  expect(screen.queryByText("Arnold Raise")).toBeNull();
  expect(screen.getByText("Arnold Press")).toBeTruthy();
  await waitFor(() =>
    expect(mockDeleteExerciseName).toHaveBeenCalledWith("arnold raise"),
  );
});

test("shows a name stored with different capital letters once", async () => {
  mockGetAllExerciseNames.mockResolvedValue([
    { id: "n1", name: "Unicorn Press" },
    { id: "n2", name: "unicorn press" },
  ]);
  const input = await renderField();

  await fireEvent.changeText(input, "unicorn");
  expect(await screen.findAllByText("Unicorn Press")).toHaveLength(1);

  await fireEvent.press(
    screen.getByRole("button", { name: "Remove from my exercises" }),
  );
  expect(screen.queryByText("Unicorn Press")).toBeNull();
});

test("shows a saved name again when it could not be deleted", async () => {
  mockDeleteExerciseName.mockRejectedValue(new Error("offline"));
  const input = await renderField();
  await fireEvent.changeText(input, "arnold");
  await screen.findByText("Arnold Raise");

  await fireEvent.press(
    screen.getByRole("button", { name: "Remove from my exercises" }),
  );

  await waitFor(() => expect(mockDeleteExerciseName).toHaveBeenCalled());
  expect(await screen.findByText("Arnold Raise")).toBeTruthy();
});

test("groups the names under their own titles", async () => {
  const input = await renderField();

  await fireEvent.changeText(input, "arnold");

  expect(await screen.findByText("My exercises")).toBeTruthy();
  expect(screen.getByText("Suggestions")).toBeTruthy();
});

test("capitalises a typed name once it is left, and keeps it as typed", async () => {
  const input = await renderField();

  await fireEvent.changeText(input, "my OWN move");
  expect(screen.getByDisplayValue("my OWN move")).toBeTruthy();

  await fireEvent(input, "blur");
  expect(screen.getByDisplayValue("My OWN Move")).toBeTruthy();

  await fireEvent(input, "focus");
  expect(screen.getByDisplayValue("my OWN move")).toBeTruthy();
  expect(screen.getByLabelText("Exercise name").props.autoCapitalize).toBe(
    "words",
  );
});

test("shows an error under the name", async () => {
  const field = (error?: string) => (
    <ExerciseNameInput title="" setTitle={jest.fn()} error={error} />
  );
  const { rerender } = await render(field(), {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  expect(screen.queryByRole("alert")).toBeNull();

  await rerender(field("Enter an exercise name to log it"));

  expect(screen.getByRole("alert")).toBeTruthy();
  expect(screen.getByText("Enter an exercise name to log it")).toBeTruthy();
});

test("takes no more than the 100 characters a name can have", async () => {
  const input = await renderField();

  expect(input.props.maxLength).toBe(100);
});

test("is set in the large bold title size", async () => {
  const input = await renderField();

  expect(input.props.className).toEqual(
    expect.stringContaining("h-[44px] p-0 text-4xl font-bold"),
  );
});
