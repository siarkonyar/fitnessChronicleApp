export type VerticalSpan = { top: number; bottom: number };

export type BubblePlacement = "above" | "below";

/**
 * Which side of a button its bubble goes on, or null when the button is not
 * fully inside the part of the page the user can see. Above is preferred;
 * below is for a button scrolled too close to the top.
 */
export function bubblePlacement(
  button: VerticalSpan,
  viewport: VerticalSpan,
  bubbleSpace: number,
): BubblePlacement | null {
  const isVisible =
    button.top >= viewport.top && button.bottom <= viewport.bottom;
  if (!isVisible) return null;

  return button.top - viewport.top >= bubbleSpace ? "above" : "below";
}
