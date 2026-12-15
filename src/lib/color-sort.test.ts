import { sortByColorSimilarity, sortHexColorsToGradient } from "#lib/color-sort";
import { hexColor } from "#lib/test-arbitraries";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";

const colors = fc.array(hexColor, { maxLength: 40 });
const shuffledColors = colors.chain((list) =>
  fc.tuple(fc.constant(list), fc.shuffledSubarray(list, { minLength: list.length })),
);
const same = (color: string) => color;

test("sorting by similarity keeps every color", () => {
  fc.assert(
    fc.property(colors, hexColor, (list, target) => {
      expect([...sortByColorSimilarity(list, target, same)].sort()).toEqual([...list].sort());
    }),
  );
});

test("the target color itself sorts first", () => {
  fc.assert(
    fc.property(colors, hexColor, (list, target) => {
      expect(sortByColorSimilarity([...list, target], target, same)[0]).toBe(target);
    }),
  );
});

test("a gradient keeps every color", () => {
  fc.assert(
    fc.property(colors, (list) => {
      expect([...sortHexColorsToGradient(list, same)].sort()).toEqual([...list].sort());
    }),
  );
});

// fails if the comparator is not a total order
test("a gradient does not depend on the input order", () => {
  fc.assert(
    fc.property(shuffledColors, ([list, shuffled]) => {
      expect(sortHexColorsToGradient(shuffled, same)).toEqual(sortHexColorsToGradient(list, same));
    }),
  );
});
