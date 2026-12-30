/**
 * Puts rows that are gone back into a list, marked as leaving, so that they
 * can slide shut. Each goes after the row it was after before, and stays as it
 * last looked.
 *
 * @param before The rows shown so far, leaving ones included.
 * @param current A row for each item that is still there.
 * @param isRemoval Whether rows went because their item was removed. Otherwise
 *   the list was replaced, and its old rows go at once.
 */
export function keepLeavingRows<Row extends { isLeaving: boolean }>(
  before: readonly Row[],
  current: readonly Row[],
  isRemoval: boolean,
  idOf: (row: Row) => string | number,
): readonly Row[] {
  const currentIds = new Set(current.map(idOf));

  return before.reduce((result, row, index) => {
    const isGone = !currentIds.has(idOf(row));
    if (!isGone || !(row.isLeaving || isRemoval)) return result;
    const previous = before[index - 1];
    const at = previous
      ? result.findIndex((other) => idOf(other) === idOf(previous)) + 1
      : 0;
    return [
      ...result.slice(0, at),
      { ...row, isLeaving: true },
      ...result.slice(at),
    ];
  }, current);
}
