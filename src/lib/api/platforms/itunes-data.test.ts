import {
  encodeItunesId,
  idSegment,
  nameSlug,
  parseIdSegment,
  parseItunesId,
  releaseSuffix,
  trimItunesCollectionPostfix,
} from "./itunes-data";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";

// parseItunesId takes at most 8 base 64 chars
const itunesId = fc.integer({ min: 0, max: 2 ** 48 - 1 });

const name = fc.string({ unit: "grapheme" });

test("an encoded id parses back to the same id", () => {
  fc.assert(fc.property(itunesId, (id) => parseItunesId(encodeItunesId(id)) === id));
});

test("an id segment parses back to its id, whatever the name", () => {
  fc.assert(
    fc.property(itunesId, name, (id, name) => {
      expect(parseIdSegment(idSegment(id, name))).toBe(id);
    }),
  );
});

test("a name slug is lowercase words joined by single dashes", () => {
  fc.assert(
    fc.property(name, (name) => {
      const slug = nameSlug(name);

      expect(slug).toMatch(/^([\p{L}\p{N}\p{M}]+(-[\p{L}\p{N}\p{M}]+)*)?$/u);
      expect(slug).toBe(slug.toLowerCase());
    }),
  );
});

test("a name slug is a fixed point", () => {
  fc.assert(fc.property(name, (name) => nameSlug(nameSlug(name)) === nameSlug(name)));
});

// vowel signs are marks, and became dashes
test("a name slug keeps the vowel signs of indic scripts", () => {
  expect(nameSlug("अरिजीत सिंह")).toBe("अरिजीत-सिंह");
  expect(nameSlug("Beyoncé")).toBe("beyonce");
  expect(nameSlug("Rosalía (Live)")).toBe("rosalia");
});

test("trimming takes off exactly one release suffix", () => {
  fc.assert(
    fc.property(
      fc.string(),
      fc.constantFrom(" - Single", " - EP", " - single"),
      (title, suffix) => {
        fc.pre(!releaseSuffix.test(title));

        expect(trimItunesCollectionPostfix(title + suffix)).toBe(title);
        expect(trimItunesCollectionPostfix(title)).toBe(title);
      },
    ),
  );
});
