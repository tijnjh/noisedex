import { getArtistNames, getMusic, searchArtists, searchMusic } from "./itunes-catalog";
import { words } from "#lib/utils";
import fc from "fast-check";
import type { ResultAlbum } from "itunes-store-api";
import { lookup, search } from "itunes-store-api";
import { beforeEach, expect, test, vi } from "vite-plus/test";

vi.mock("itunes-store-api", () => ({ lookup: vi.fn(), search: vi.fn() }));

const mockLookup = vi.mocked(lookup);
const mockSearch = vi.mocked(search);

beforeEach(() => {
  mockLookup.mockReset();
  mockSearch.mockReset();
});

const album = fc.record({
  wrapperType: fc.constant("collection" as const),
  collectionType: fc.constant("Album" as const),
  collectionId: fc.integer({ min: 1, max: 1e6 }),
  artistId: fc.integer({ min: 1, max: 3 }),
  artistName: fc.constant("x"),
  collectionName: fc.constantFrom("Abbey Road", "abbey road ", "Help!", "Help! - EP"),
  trackCount: fc.integer({ min: 1, max: 3 }),
  collectionExplicitness: fc.constantFrom("explicit", "cleaned", "notExplicit"),
  releaseDate: fc.constantFrom(
    "2001-01-01T00:00:00Z",
    "2002-01-01T00:00:00Z",
    "2003-01-01T00:00:00Z",
  ),
}) as fc.Arbitrary<ResultAlbum>;

const editionKey = (album: ResultAlbum) =>
  JSON.stringify([album.artistId, album.collectionName.toLowerCase().trim(), album.trackCount]);

async function artistAlbums(albums: ResultAlbum[]) {
  mockLookup.mockImplementation(
    async (_, __, options) =>
      (options?.entity === "album"
        ? { resultCount: albums.length, results: albums }
        : { resultCount: 1, results: [{ wrapperType: "artist", artistId: 1 }] }) as never,
  );

  const music = await getMusic(1, "us");
  if (music?.type !== "artist") throw new Error("not an artist");
  return music.albums;
}

test("an artist shows one edition of each release, explicit over clean, then the earliest", async () => {
  await fc.assert(
    fc.asyncProperty(fc.array(album, { maxLength: 15 }), async (albums) => {
      const merged = await artistAlbums(albums);

      expect(new Set(merged.map(editionKey)).size).toBe(merged.length);
      expect(new Set(merged.map(editionKey))).toEqual(new Set(albums.map(editionKey)));

      for (const kept of merged) {
        const editions = albums.filter((album) => editionKey(album) === editionKey(kept));
        const preferred = editions.some((album) => album.collectionExplicitness !== "cleaned")
          ? editions.filter((album) => album.collectionExplicitness !== "cleaned")
          : editions;

        expect(preferred).toContain(kept);
        expect(kept.releaseDate).toBe(preferred.map((album) => album.releaseDate).sort()[0]);
      }
    }),
  );
});

test("artist names are looked up in chunks of at most 200, each id once", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.uniqueArray(fc.integer({ min: 1, max: 1e9 }), { maxLength: 650 }),
      async (ids) => {
        mockLookup.mockReset();
        mockLookup.mockImplementation(
          async (_, query) =>
            ({
              resultCount: 0,
              results: String(query)
                .split(",")
                .map((id) => ({ wrapperType: "artist", artistName: `artist ${id}` })),
            }) as never,
        );

        const names = await getArtistNames(ids, "us");
        const chunks = mockLookup.mock.calls.map(([, query]) =>
          String(query).split(",").map(Number),
        );

        for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(200);
        expect(chunks.flat()).toEqual(ids);
        expect(names).toEqual(ids.map((id) => `artist ${id}`));
      },
    ),
  );
});

test("artist search keeps one artist per name", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(fc.constantFrom("Drake", "drake", "DRAKE!", "Adele", "Ad ele"), { maxLength: 10 }),
      async (names) => {
        mockSearch.mockResolvedValueOnce({
          resultCount: names.length,
          results: names.map((artistName) => ({ artistName })),
        } as never);

        const keys = (await searchArtists("x", "us")).map((artist) =>
          words(artist.artistName).join(" "),
        );
        expect(new Set(keys).size).toBe(keys.length);
        expect(new Set(keys)).toEqual(new Set(names.map((name) => words(name).join(" "))));
      },
    ),
  );
});

// saves a round trip per artist page
test("an artist asks for its songs and albums at the same time", async () => {
  const pending: string[] = [];
  mockLookup.mockImplementation((_, __, options) => {
    pending.push(String(options?.entity));
    return new Promise(() => {}) as never;
  });

  void getMusic(1, "us");
  await Promise.resolve();

  expect(pending.sort()).toEqual(["album", "song"]);
});

test("a failed album lookup does not fail an album or track page", async () => {
  mockLookup.mockImplementation(async (_, __, options) => {
    if (options?.entity === "album") throw new Error("Service Unavailable");
    return {
      resultCount: 1,
      results: [{ wrapperType: "track", kind: "song", trackId: 1 }],
    } as never;
  });

  expect((await getMusic(1, "us"))?.type).toBe("track");
});

// regression (7372833): media=music made itunes return nothing
test("no itunes request asks for a media type", async () => {
  mockLookup.mockResolvedValue({ resultCount: 0, results: [] } as never);
  mockSearch.mockResolvedValue({ resultCount: 0, results: [] } as never);

  await getMusic(1, "us");
  await getArtistNames([1, 2], "us");
  await searchArtists("a", "us");
  await searchMusic("a", "us");

  for (const [, , options] of [...mockLookup.mock.calls, ...mockSearch.mock.calls]) {
    expect(options ?? {}).not.toHaveProperty("media");
  }
});
