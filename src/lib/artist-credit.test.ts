import { isJointCredit, nameKey, splitArtistCredit } from "#lib/artist-credit";
import { creditName, joinCredit } from "#lib/test-arbitraries";
import fc from "fast-check";
import { expect, test, vi } from "vite-plus/test";

vi.mock("#lib/api/platforms/itunes", () => ({ getArtistNames: async () => [] }));

const names = fc.array(creditName, { minLength: 1, maxLength: 5 });

// like "Years & Years"
const ampersandName = fc
  .tuple(creditName, creditName)
  .map(([a, b]) => `${a} & ${b}`)
  .filter((name) => !name.includes("\0"));

test("a credit splits back into the names it was made of", () => {
  fc.assert(
    fc.property(names, (names) => {
      expect(splitArtistCredit(joinCredit(names))).toEqual(names);
    }),
  );
});

test("known names with an & in them stay whole", () => {
  fc.assert(
    fc.property(
      fc.array(fc.oneof(creditName, ampersandName), { minLength: 1, maxLength: 5 }),
      (names) => {
        fc.pre(new Set(names).size === names.length);

        expect(splitArtistCredit(joinCredit(names), names)).toEqual(names);
      },
    ),
  );
});

test("a known name with a comma in it stays whole", () => {
  expect(splitArtistCredit("Earth, Wind & Fire & Ludacris", ["Earth, Wind & Fire"])).toEqual([
    "Earth, Wind & Fire",
    "Ludacris",
  ]);
  expect(splitArtistCredit("Years & Years & Kylie", ["Years & Years"])).toEqual([
    "Years & Years",
    "Kylie",
  ]);
});

test("a known name only matches whole entries", () => {
  expect(splitArtistCredit("Like Mike, Mike & Dimitri", ["Mike"])).toEqual([
    "Like Mike",
    "Mike",
    "Dimitri",
  ]);
});

test("split names are never empty, padded or masked", () => {
  fc.assert(
    fc.property(fc.string(), fc.array(fc.string()), (credit, known) => {
      fc.pre(!credit.includes("\0") && known.every((name) => !name.includes("\0")));

      for (const name of splitArtistCredit(credit, known)) {
        expect(name).not.toBe("");
        expect(name).toBe(name.trim());
        expect(name).not.toContain("\0");
      }
    }),
  );
});

test("a credit is joint exactly when it splits into more than one name", () => {
  fc.assert(
    fc.property(names, (names) => {
      const credit = joinCredit(names);
      expect(isJointCredit(credit)).toBe(splitArtistCredit(credit).length > 1);
    }),
  );
});

test("a name key is a fixed point", () => {
  fc.assert(
    fc.property(
      fc.string({ unit: "grapheme" }),
      (name) => nameKey(nameKey(name)) === nameKey(name),
    ),
  );
});
