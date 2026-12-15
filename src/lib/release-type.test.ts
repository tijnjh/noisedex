import { trimItunesCollectionPostfix } from "#lib/api/platforms/itunes-data";
import {
  isSingleRelease,
  matchesReleaseFilter,
  releaseFilters,
  releaseSubtitle,
} from "#lib/release-type";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";

const collectionName = fc
  .tuple(
    fc.string(),
    fc.constantFrom("", " - Single", " - EP", " - single", " - ep", "Single", " EP"),
  )
  .map(([title, suffix]) => title + suffix);

test("every release is kept by All and by exactly one other filter", () => {
  fc.assert(
    fc.property(collectionName, (name) => {
      expect(matchesReleaseFilter(name, "All")).toBe(true);
      expect(
        releaseFilters.filter((filter) => filter !== "All" && matchesReleaseFilter(name, filter)),
      ).toHaveLength(1);
    }),
  );
});

test("a release is an album exactly when it has no suffix to trim", () => {
  fc.assert(
    fc.property(collectionName, (name) => {
      expect(matchesReleaseFilter(name, "LPs")).toBe(trimItunesCollectionPostfix(name) === name);
    }),
  );
});

test("a one track single is in the singles filter", () => {
  fc.assert(
    fc.property(collectionName, fc.nat(30), (name, trackCount) => {
      if (isSingleRelease(name, trackCount)) {
        expect(trackCount).toBe(1);
        expect(matchesReleaseFilter(name, "Singles")).toBe(true);
      }
    }),
  );
});

test("the subtitle counts tracks in the right number", () => {
  fc.assert(
    fc.property(collectionName, fc.nat(500), (collectionName, trackCount) => {
      expect(releaseSubtitle({ collectionName, trackCount })).toMatch(
        trackCount === 1 ? / · 1 track$/ : new RegExp(` · ${trackCount} tracks$`),
      );
    }),
  );
});
