/** The rows of the set editor, including one that is sliding away. */
import type { FormSet } from "@/hooks/useExerciseSets";
import { useSetRows } from "@/hooks/useSetRows";
import { act, renderHook } from "@testing-library/react-native";

const set = (id: number): FormSet => ({
  id,
  setType: "normal",
  value: "60",
  reps: "8",
});
const [A, B, C] = [set(0), set(1), set(2)];

interface Props {
  sets: readonly FormSet[];
  openId: number | null;
}

const renderRows = (initialProps: Props) =>
  renderHook(({ sets, openId }: Props) => useSetRows(sets, openId), {
    initialProps,
  });

test("numbers the sets and marks the open one", async () => {
  const { result } = await renderRows({ sets: [A, B], openId: 1 });

  expect(result.current.rows).toEqual([
    { set: A, number: 1, isOpen: false, isLeaving: false },
    { set: B, number: 2, isOpen: true, isLeaving: false },
  ]);
});

test.each([
  ["first", 0, [B, C]],
  ["middle", 1, [A, C]],
  ["last", 2, [A, B]],
])("keeps a removed %s set in its place until it is dropped", async (_name, id, rest) => {
  const { result, rerender } = await renderRows({ sets: [A, B, C], openId: id });

  await rerender({ sets: rest, openId: null });

  expect(result.current.rows.map((row) => row.set.id)).toEqual([0, 1, 2]);
  expect(result.current.rows[id]).toMatchObject({ isLeaving: true, isOpen: true });

  await act(async () => result.current.dropRow(id));
  expect(result.current.rows.map((row) => row.set)).toEqual(rest);
});

test("numbers the others without the removed set", async () => {
  const { result, rerender } = await renderRows({ sets: [A, B, C], openId: 0 });

  await rerender({ sets: [B, C], openId: null });

  expect(result.current.rows.map((row) => row.number)).toEqual([1, 1, 2]);
});

test("lets sets that were replaced by loading go at once", async () => {
  const { result, rerender } = await renderRows({ sets: [A, B, C], openId: null });

  await rerender({ sets: [A], openId: null });

  expect(result.current.rows.map((row) => row.set)).toEqual([A]);
});
