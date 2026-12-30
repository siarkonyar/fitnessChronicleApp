/** Kept free above and below a panel that is scrolled into view. */
const GAP = 8;

interface PanelInScroll {
  /** Where the panel starts in the content, and how high it is. */
  top: number;
  height: number;
  /** How far the content is scrolled, and how much of it can be seen. */
  offset: number;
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
  visible,
}: PanelInScroll): number | null {
  const start = Math.max(0, top - GAP);
  const end = top + height + GAP;

  if (start < offset || end - start > visible) {
    return start === offset ? null : start;
  }
  return end > offset + visible ? end - visible : null;
}
