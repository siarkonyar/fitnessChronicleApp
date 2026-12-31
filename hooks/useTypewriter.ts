import { useEffect, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";

const TICK_MS = 30;
/** The share of the waiting text typed per tick, so a long wait is caught up. */
const CATCH_UP_TICKS = 30;

const isHighSurrogate = (code: number) => code >= 0xd800 && code <= 0xdbff;

/**
 * Types a text out letter by letter. The reply arrives in uneven pieces, and
 * this evens them out. An empty text starts over. With Reduce Motion on, the
 * text is just there.
 */
export function useTypewriter(text: string): {
  typed: string;
  isTyping: boolean;
} {
  const isReduced = useReducedMotion();
  const [length, setLength] = useState(0);
  if (text === "" && length !== 0) setLength(0);

  const isTyping = !isReduced && length < text.length;

  useEffect(() => {
    if (!isTyping) return;

    const timer = setInterval(
      () =>
        setLength((current) =>
          Math.min(
            text.length,
            current + Math.max(1, Math.ceil((text.length - current) / CATCH_UP_TICKS)),
          ),
        ),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [isTyping, text.length]);

  if (!isTyping) return { typed: text, isTyping };

  // Never half of an emoji.
  const end = isHighSurrogate(text.charCodeAt(length - 1)) ? length - 1 : length;
  return { typed: text.slice(0, end), isTyping };
}
