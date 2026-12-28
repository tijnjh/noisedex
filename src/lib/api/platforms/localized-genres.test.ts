import localizedGenres from "./localized-genres.json" with { type: "json" };
import { expect, test } from "vite-plus/test";

const parents = Object.keys(localizedGenres);
const names = Object.values(localizedGenres).flat();

test("a localized genre has one parent", () => {
  expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
});

// the homepage hides localized genres, so the globe of one would be out of reach
test("a parent is not a localized genre itself", () => {
  expect(parents.filter((parent) => names.includes(parent))).toEqual([]);
});
