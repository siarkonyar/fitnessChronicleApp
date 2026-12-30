/** The rows of a label list, including one that is sliding away. */
import { useLabelRows, type SavedLabel } from "@/hooks/useLabelRows";
import { act, renderHook } from "@testing-library/react-native";

const label = (id: string): SavedLabel => ({ id, label: id, description: id });
const [A, B, C] = ["a", "b", "c"].map(label);

interface Props {
  labels: readonly SavedLabel[];
  openId: string | null;
}

const renderRows = (initialProps: Props) =>
  renderHook(({ labels, openId }: Props) => useLabelRows(labels, openId), {
    initialProps,
  });

const shown = (rows: readonly { label: SavedLabel }[]) =>
  rows.map((row) => row.label.id);

test("marks the open label", async () => {
  const { result } = await renderRows({ labels: [A, B], openId: "b" });

  expect(result.current.rows).toEqual([
    { label: A, isOpen: false, isNew: false, isLeaving: false },
    { label: B, isOpen: true, isNew: false, isLeaving: false },
  ]);
});

test("keeps a deleted label in its place, as it looked, until dropped", async () => {
  const { result, rerender } = await renderRows({ labels: [A, B, C], openId: "b" });

  // Loading again makes new objects for labels that did not change.
  await rerender({ labels: [{ ...A }, { ...C }], openId: null });

  expect(shown(result.current.rows)).toEqual(["a", "b", "c"]);
  expect(result.current.rows[1]).toMatchObject({ isLeaving: true, isOpen: true });

  await act(async () => result.current.dropRow("b"));
  expect(shown(result.current.rows)).toEqual(["a", "c"]);
});

test("marks a label that was added to the list", async () => {
  const { result, rerender } = await renderRows({ labels: [B], openId: null });

  await rerender({ labels: [A, B], openId: null });

  expect(result.current.rows.map((row) => row.isNew)).toEqual([true, false]);
});

test("swaps the samples of a skeleton for the labels at once", async () => {
  const { result, rerender } = await renderRows({ labels: [A, B, C], openId: null });

  await rerender({ labels: [label("d"), label("e")], openId: null });

  expect(result.current.rows).toEqual([
    { label: label("d"), isOpen: false, isNew: false, isLeaving: false },
    { label: label("e"), isOpen: false, isNew: false, isLeaving: false },
  ]);
});
