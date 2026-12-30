/** The state behind the create and edit program pages. */
import { useProgramForm } from "@/hooks/useProgramForm";
import type { ProgramDay } from "@/lib/programForm";
import { act, renderHook } from "@testing-library/react-native";

jest.mock("@react-native-firebase/firestore", () => ({
  Timestamp: class {},
}));

const PUSH: ProgramDay = {
  isRestDay: false,
  label: { label: "💪", description: "Push" },
};
const REST: ProgramDay = { isRestDay: true };

interface Props {
  name?: string;
  days?: ProgramDay[];
}

const renderForm = (initialProps: Props = {}) =>
  renderHook(({ name, days }: Props) => useProgramForm(name, days), {
    initialProps,
  });

test("starts empty", async () => {
  const { result } = await renderForm();

  expect(result.current.name).toBe("");
  expect(result.current.toDays()).toEqual([]);
});

test("starts with a program, and ignores later versions of it", async () => {
  const { result, rerender } = await renderForm({ name: "PPL", days: [PUSH] });
  await act(async () => result.current.setName("Push Pull"));

  await rerender({ name: "Other", days: [REST, REST] });

  expect(result.current.name).toBe("Push Pull");
  expect(result.current.toDays()).toEqual([PUSH]);
});

test("applies every change of one moment", async () => {
  const { result } = await renderForm({ days: [PUSH] });
  const [push] = result.current.days;

  await act(async () => {
    result.current.addDay();
    result.current.addDay();
    result.current.toggleRestDay(push.id);
  });

  expect(result.current.toDays()).toEqual([
    REST,
    { isRestDay: false },
    { isRestDay: false },
  ]);
});
