/** Rows that slide in when added and shut when removed. */
import { useSlidingRows } from "@/hooks/useSlidingRows";
import { act, renderHook } from "@testing-library/react-native";

const [A, B, C] = [{ id: 1 }, { id: 2 }, { id: 3 }];

const renderRows = (items: { id: number }[]) =>
  renderHook((props: { items: { id: number }[] }) => useSlidingRows(props.items), {
    initialProps: { items },
  });

test("has the first rows there from the start", async () => {
  const { result } = await renderRows([A, B]);

  expect(result.current.rows).toEqual([
    { item: A, number: 1, isNew: false, isLeaving: false },
    { item: B, number: 2, isNew: false, isLeaving: false },
  ]);
});

test("marks only an added row as new", async () => {
  const { result, rerender } = await renderRows([A]);

  await rerender({ items: [A, B] });

  expect(result.current.rows.map(({ isNew }) => isNew)).toEqual([false, true]);
});

test("keeps a removed row as it looked until it is dropped", async () => {
  const { result, rerender } = await renderRows([A, B, C]);

  await rerender({ items: [A, C] });

  expect(result.current.rows).toMatchObject([
    { item: A, number: 1, isLeaving: false },
    { item: B, number: 2, isLeaving: true },
    { item: C, number: 2, isLeaving: false },
  ]);

  await act(async () => result.current.dropRow(B.id));
  expect(result.current.rows.map(({ item }) => item)).toEqual([A, C]);
});
