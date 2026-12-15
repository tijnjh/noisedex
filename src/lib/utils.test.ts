import { capitalizeWords, formatMillis, isoDuration, words } from "#lib/utils";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";

const millis = fc.integer({ min: 0, max: 10 ** 10 });

test("a formatted duration reads back as the same whole seconds", () => {
  fc.assert(
    fc.property(millis, (ms) => {
      const text = formatMillis(ms);

      expect(text).toMatch(/^(\d+:[0-5]\d|[1-9]\d*:[0-5]\d:[0-5]\d)$/);
      expect(text.split(":").reduce((total, part) => total * 60 + Number(part), 0)).toBe(
        Math.trunc(ms / 1000),
      );
    }),
  );
});

test("an iso duration is whole seconds, and missing for a missing length", () => {
  fc.assert(fc.property(millis, (ms) => /^PT\d+S$/.test(isoDuration(ms)!)));

  for (const missing of [NaN, Infinity, undefined as unknown as number]) {
    expect(isoDuration(missing)).toBeUndefined();
  }
});

test("words are lowercase letters and digits, and splitting them again changes nothing", () => {
  fc.assert(
    fc.property(fc.string({ unit: "grapheme" }), (text) => {
      const found = words(text);

      for (const word of found) expect(word).toMatch(/^[\p{L}\p{N}]+$/u);
      expect(words(found.join(" "))).toEqual(found);
    }),
  );
});

test("capitalizing words twice is the same as once", () => {
  fc.assert(
    fc.property(fc.string({ unit: "grapheme" }), (text) => {
      const once = capitalizeWords(text);
      expect(capitalizeWords(once)).toBe(once);
    }),
  );

  expect(capitalizeWords("rock 'n' roll")).toBe("Rock 'n' Roll");
});
