import { genreNameToSlug } from "./everynoise-data";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";

test("a genre slug is only lowercase ascii letters and digits", () => {
  fc.assert(
    fc.property(fc.string({ unit: "grapheme" }), (genre) =>
      /^[a-z0-9]*$/.test(genreNameToSlug(genre)),
    ),
  );
});

// an alias to an alias gives one genre two slugs
test("a genre slug is a fixed point", () => {
  fc.assert(
    fc.property(fc.string({ unit: "grapheme" }), (genre) => {
      const slug = genreNameToSlug(genre);
      expect(genreNameToSlug(slug)).toBe(slug);
    }),
  );

  for (const alias of [
    "alternative",
    "electronic",
    "psychedelic",
    "urbano",
    "rnb",
    "heavy metal",
  ]) {
    const slug = genreNameToSlug(alias);
    expect(genreNameToSlug(slug)).toBe(slug);
  }
});

// regression: the old slug function dropped digits
test("a genre slug keeps digits", () => {
  expect(genreNameToSlug("2-step")).toBe("2step");
  expect(genreNameToSlug("8-bit")).toBe("8bit");
});

test("a genre slug ignores case, spaces, punctuation and accents", () => {
  expect(genreNameToSlug("Musique Québécoise")).toBe(genreNameToSlug("musique quebecoise"));
  expect(genreNameToSlug("Hip-Hop")).toBe(genreNameToSlug("hip hop"));
});
