import { buildReleaseTimeline } from "#lib/release-timeline";
import { releaseDate } from "#lib/test-arbitraries";
import fc from "fast-check";
import type { ResultAlbum } from "itunes-store-api";
import { expect, test } from "vite-plus/test";

const releases = fc
  .array(releaseDate, { maxLength: 30 })
  .map((dates) => dates.map((releaseDate, i) => ({ collectionId: i, releaseDate }) as ResultAlbum));

test("the timeline holds every release, newest first", () => {
  fc.assert(
    fc.property(releases, (list) => {
      const flat = buildReleaseTimeline(list).flatMap((year) =>
        year.entries.map((entry) => entry.release),
      );

      expect([...flat].sort((a, b) => a.collectionId - b.collectionId)).toEqual(list);

      for (const [a, b] of flat.slice(1).map((b, i) => [flat[i], b])) {
        expect(a.releaseDate >= b.releaseDate).toBe(true);
      }
    }),
  );
});

test("each year shows up once, newest first, holding only its own releases", () => {
  fc.assert(
    fc.property(releases, (list) => {
      const years = buildReleaseTimeline(list);

      for (const [a, b] of years.slice(1).map((b, i) => [years[i], b]))
        expect(a.year).toBeGreaterThan(b.year);

      for (const { year, entries } of years) {
        for (const entry of entries) expect(entry.dateTime.startsWith(`${year}-`)).toBe(true);
      }
    }),
  );
});

test("a month label shows on the first release of each month, and only there", () => {
  fc.assert(
    fc.property(releases, (list) => {
      const entries = buildReleaseTimeline(list).flatMap((year) => year.entries);

      entries.forEach((entry, i) => {
        const newMonth = i === 0 || entries[i - 1].dateTime !== entry.dateTime;
        expect(entry.month !== undefined).toBe(newMonth);
      });
    }),
  );
});
