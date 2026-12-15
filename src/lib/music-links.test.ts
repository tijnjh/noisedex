import { parseIdSegment } from "#lib/api/platforms/itunes-data";
import {
  albumParams,
  artistParams,
  musicPath,
  trackAlbumParams,
  trackParams,
} from "#lib/music-links";
import { anyName, itunesId } from "#lib/test-arbitraries";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";

// loadMusic redirects to the canonical url. a wrong id there loads the wrong page or loops
const loadedId = ({ artist, release }: { artist: string; release?: string }) =>
  parseIdSegment(release ?? artist);

const credit = fc.record({
  artistId: fc.option(itunesId, { nil: undefined }),
  artistName: anyName,
});

test("an artist url loads that artist", () => {
  fc.assert(
    fc.property(itunesId, anyName, (artistId, artistName) => {
      expect(loadedId(artistParams({ artistId, artistName }))).toBe(artistId);
    }),
  );
});

test("an album url loads that album, with or without an artist id", () => {
  fc.assert(
    fc.property(credit, itunesId, anyName, (credit, collectionId, collectionName) => {
      const params = albumParams({ ...credit, collectionId, collectionName });

      expect(loadedId(params)).toBe(collectionId);
      expect(params.release === undefined).toBe(!credit.artistId);
    }),
  );
});

test("a track url loads that track", () => {
  fc.assert(
    fc.property(credit, itunesId, anyName, (credit, trackId, trackName) => {
      expect(loadedId(trackParams({ ...credit, trackId, trackName }))).toBe(trackId);
    }),
  );
});

test("the album of a track goes under the album artist when there is one", () => {
  fc.assert(
    fc.property(
      credit,
      fc.option(itunesId, { nil: undefined }),
      itunesId,
      anyName,
      (credit, collectionArtistId, collectionId, collectionName) => {
        const params = trackAlbumParams({
          ...credit,
          trackId: 1,
          trackName: "x",
          collectionId,
          collectionName,
          collectionArtistId,
        });

        expect(loadedId(params)).toBe(collectionId);
        const artistId = collectionArtistId ?? credit.artistId;
        if (artistId) expect(parseIdSegment(params.artist)).toBe(artistId);
      },
    ),
  );
});

test("a music path decodes back to its params", () => {
  fc.assert(
    fc.property(credit, itunesId, anyName, (credit, trackId, trackName) => {
      const params = trackParams({ ...credit, trackId, trackName });
      const [, artist, release] = musicPath(params).split("/").map(decodeURIComponent);

      expect({ artist, release }).toEqual(params);
    }),
  );
});
