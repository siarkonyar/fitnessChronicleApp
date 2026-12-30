import { pickSymbol } from "@/lib/labelSymbol";

test.each([
  ["nothing", "", ""],
  ["only spaces", "  ", ""],
  ["a letter, in upper case", "p", "P"],
  ["a digit", "7", "7"],
  ["an accented letter in one or two parts", "e\u0301", "E\u0301"],
  ["a letter that has no single capital", "ß", "ß"],
  ["a plain emoji", "💪", "💪"],
  ["an emoji drawn in colour by a selector", "❤️", "❤️"],
  ["a skin tone", "💪🏽", "💪🏽"],
  ["a joined emoji", "👨‍👩‍👧‍👦", "👨‍👩‍👧‍👦"],
  ["a joined emoji with a skin tone and a selector", "🏋🏽‍♀️", "🏋🏽‍♀️"],
  ["a flag", "🇬🇧", "🇬🇧"],
  ["a flag made of tags", "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "🏴󠁧󠁢󠁳󠁣󠁴󠁿"],
  ["a keycap", "1️⃣", "1️⃣"],
])("keeps %s", (_name, text, symbol) => {
  expect(pickSymbol(text, "")).toBe(symbol);
});

test.each([
  ["a letter after a letter", "Pl", "P", "L"],
  ["an emoji after a letter", "P💪🏽", "P", "💪🏽"],
  ["a letter after a joined emoji", "👩‍🚀a", "👩‍🚀", "A"],
  ["a second flag", "🇬🇧🇹🇷", "🇬🇧", "🇹🇷"],
  ["a letter before the current one", "LP", "P", "L"],
  ["an emoji before the current one", "🎣👩‍🚀", "👩‍🚀", "🎣"],
  ["the same letter again", "PP", "P", "P"],
  ["a space after the symbol", "P ", "P", "P"],
  ["a pasted word", "Pull", "", "L"],
])("takes the last one typed: %s", (_name, text, current, symbol) => {
  expect(pickSymbol(text, current)).toBe(symbol);
});

test("drops the invisible rest of a half deleted emoji", () => {
  expect(pickSymbol("👩\u200D", "👩‍🚀")).toBe("👩");
  expect(pickSymbol("\u200D", "👩‍🚀")).toBe("");
});
