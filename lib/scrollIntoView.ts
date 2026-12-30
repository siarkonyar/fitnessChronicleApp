/** Kept free above and below a panel that is scrolled into view. */
const GAP = 8;

interface PanelInScroll {
  /** Where the panel starts in the content, and how high it is. */
  top: number;
  height: number;
  /** How far the content is scrolled. */
  offset: number;
  /** How much of the page's start is behind a header. */
  covered?: number;
  /** How much of the content can be seen, below that header. */
  visible: number;
}

/**
 * The scroll position that shows a whole panel, or its start when it is too
 * tall. Null when there is no need to scroll.
 */
export function offsetToShow({
  top,
  height,
  offset,
  covered = 0,
  visible,
}: PanelInScroll): number | null {
  const start = Math.max(0, top - GAP);
  const end = top + height + GAP;

  const viewStart = offset + covered;

  if (start < viewStart || end - start > visible) {
    const startOffset = Math.max(0, start - covered);
    return startOffset === offset ? null : startOffset;
  }
  return end > viewStart + visible ? end - covered - visible : null;
}
