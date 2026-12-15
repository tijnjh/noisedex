import { nameKey } from "#lib/artist-credit";
import { getCollaborators } from "#lib/collaborators";
import { creditName, joinCredit } from "#lib/test-arbitraries";
import fc from "fast-check";
import type { ResultAlbum } from "itunes-store-api";
import { expect, test, vi } from "vite-plus/test";

vi.mock("#lib/api/platforms/itunes", () => ({ getArtistNames: async () => [] }));

const self = { artistId: 1, artistName: "Self" };

const release = fc
  .record({
    names: fc.array(fc.oneof(creditName, fc.constant(self.artistName)), {
      minLength: 1,
      maxLength: 4,
    }),
    featured: fc.array(creditName, { maxLength: 2 }),
    collectionId: fc.integer({ min: 1, max: 20 }),
    artistId: fc.integer({ min: 1, max: 50 }),
    djMix: fc.boolean(),
  })
  .map(
    ({ names, featured, collectionId, artistId, djMix }) =>
      ({
        artistId,
        artistName: joinCredit(names),
        collectionId,
        collectionName: `album ${collectionId}${djMix ? " (DJ Mix)" : ""}${
          featured.length ? ` (feat. ${joinCredit(featured)})` : ""
        }`,
      }) as ResultAlbum,
  );

const releases = fc.array(release, { maxLength: 12 });

const counts = (releases: ResultAlbum[]) =>
  getCollaborators(self, releases)
    .rough.map(({ name, releases }) => [nameKey(name), releases] as const)
    .sort(([a], [b]) => a.localeCompare(b));

test("the artist is never their own collaborator, and nobody is listed twice", () => {
  fc.assert(
    fc.property(releases, (releases) => {
      const keys = getCollaborators(self, releases).rough.map(({ name }) => nameKey(name));

      expect(keys).not.toContain(nameKey(self.artistName));
      expect(new Set(keys).size).toBe(keys.length);
    }),
  );
});

test("collaborators are sorted by release count, then name", () => {
  fc.assert(
    fc.property(releases, (releases) => {
      const found = getCollaborators(self, releases).rough;

      for (const [a, b] of found.slice(1).map((b, i) => [found[i], b])) {
        expect(
          a.releases > b.releases ||
            (a.releases === b.releases && a.name.localeCompare(b.name) <= 0),
        ).toBe(true);
      }
    }),
  );
});

test("a release count is at most the number of different releases", () => {
  fc.assert(
    fc.property(releases, (releases) => {
      const distinct = new Set(releases.map((release) => release.collectionId)).size;

      for (const { releases: count } of getCollaborators(self, releases).rough) {
        expect(count).toBeGreaterThan(0);
        expect(count).toBeLessThanOrEqual(distinct);
      }
    }),
  );
});

test("the order of the releases does not change who collaborated how often", () => {
  fc.assert(
    fc.property(
      releases.chain((list) =>
        fc.tuple(fc.constant(list), fc.shuffledSubarray(list, { minLength: list.length })),
      ),
      ([list, shuffled]) => {
        expect(counts(shuffled)).toEqual(counts(list));
      },
    ),
  );
});

test("dj mixes add no collaborators", () => {
  fc.assert(
    fc.property(releases, release, (releases, extra) => {
      const mix = { ...extra, collectionName: `${extra.collectionName} (DJ Mix)` };
      expect(counts([...releases, mix])).toEqual(counts(releases));
    }),
  );
});
