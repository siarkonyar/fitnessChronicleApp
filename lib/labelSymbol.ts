/**
 * Everything a reader sees as one symbol. In order: a flag, which is a pair of
 * letters; an emoji with its skin tone, tags and joined parts; any other
 * visible character with its accents.
 *
 * Written out because Hermes has no Intl.Segmenter.
 */
const SYMBOL =
  /[\u{1F1E6}-\u{1F1FF}]{2}|\p{Extended_Pictographic}[\p{M}\p{Emoji_Modifier}\u{E0020}-\u{E007F}]*(?:\u200D\p{Extended_Pictographic}[\p{M}\p{Emoji_Modifier}]*)*|[^\p{M}\p{C}\p{Z}]\p{M}*/gu;

const symbolsIn = (text: string): string[] => text.match(SYMBOL) ?? [];

/** In upper case, unless that takes more than one letter, as with "ß". */
function toUpperSymbol(symbol: string): string {
  const upper = symbol.toUpperCase();
  return symbolsIn(upper).length === 1 ? upper : symbol;
}

/**
 * The one letter or emoji to keep of a label's symbol field: the last one
 * typed.
 *
 * @param text What the field holds now.
 * @param current The symbol it held before. When that is still at the end, the
 *   new one was typed in front of it.
 */
export function pickSymbol(text: string, current: string): string {
  const symbols = symbolsIn(text).map(toUpperSymbol);
  const last = symbols.at(-1) ?? "";
  return last === current ? (symbols.at(-2) ?? last) : last;
}
