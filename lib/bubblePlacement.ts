export type VerticalSpan = { top: number; bottom: number };

/** Free height on each side of a button, up to the edge of the visible page. */
export type BubbleRoom = { above: number; below: number };

export type BubblePlacement = "above" | "below";

/** The room around a button, or null when it is not fully on screen. */
export function bubbleRoom(
  button: VerticalSpan,
  viewport: VerticalSpan,
): BubbleRoom | null {
  const above = button.top - viewport.top;
  const below = viewport.bottom - button.bottom;

  return above >= 0 && below >= 0 ? { above, below } : null;
}

/** The side a bubble of this height goes on: above if it fits, else below. */
export function bubblePlacement(
  room: BubbleRoom,
  height: number,
): BubblePlacement | null {
  if (room.above >= height) return "above";
  return room.below >= height ? "below" : null;
}
