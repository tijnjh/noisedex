import { day } from "#lib/cache.server";
import { env } from "cloudflare:workers";
import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";
import { getIndexedArtist } from "./artist-index.server";
import type * as catalog from "./itunes-catalog";

type Music = NonNullable<Awaited<ReturnType<typeof catalog.getMusic>>>;
type StoredArtist = Extract<Music, { type: "artist" }>;

// cloudflare has no spending cap for d1. an artist is written once in this time at most, and only
// artists in the index are saved, so the number of rows and writes has a limit
const freshFor = 30 * day;

// the site doesnt use these. without them, all artists fit in the 5 GB that the plan includes
const unusedFields = new Set([
  "amgArtistId",
  "artistViewUrl",
  "artworkUrl30",
  "collectionArtistViewUrl",
  "collectionCensoredName",
  "collectionPrice",
  "contentAdvisoryRating",
  "copyright",
  "country",
  "currency",
  "isStreamable",
  "trackCensoredName",
  "trackPrice",
]);

const compress = (music: StoredArtist) =>
  brotliCompressSync(
    JSON.stringify(music, (key, value) => (unusedFields.has(key) ? undefined : value)),
    // the default quality is slow, and only a little smaller
    { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } },
  );

// never rejects: without the database, pages load from itunes as before
export async function readArtist(id: number) {
  try {
    const row = await env.DB?.prepare("SELECT data, saved_at FROM artists WHERE id = ?")
      .bind(id)
      .first<{ data: number[]; saved_at: number }>();
    if (!row) return;

    return {
      music: JSON.parse(brotliDecompressSync(new Uint8Array(row.data)).toString()) as StoredArtist,
      isFresh: Date.now() - row.saved_at < freshFor,
    };
  } catch (error) {
    console.error("reading a saved artist failed", error);
  }
}

export async function saveArtist(music: StoredArtist) {
  try {
    const id = music.artist.artistId;
    if (!env.DB || !(await getIndexedArtist(id))) return;

    const now = Date.now();

    await env.DB.prepare(
      `INSERT INTO artists (id, data, saved_at) VALUES (?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET data = excluded.data, saved_at = excluded.saved_at
       WHERE artists.saved_at < ?`,
    )
      .bind(id, compress(music), now, now - freshFor)
      .run();
  } catch (error) {
    console.error("saving an artist failed", error);
  }
}

// an album or track from the saved data of its artist. itunes gives 200 songs per artist at most,
// so an album can have fewer tracks than it should
export async function readRelease(artistId: number, id: number) {
  const music = (await readArtist(artistId))?.music;
  if (!music) return;

  const track = music.tracks.find(({ trackId }) => trackId === id);
  if (track) return { type: "track" as const, track };

  const album = music.albums.find(({ collectionId }) => collectionId === id);
  if (!album) return;

  const tracks = music.tracks
    .filter(({ collectionId }) => collectionId === id)
    .sort((a, b) => a.discNumber - b.discNumber || a.trackNumber - b.trackNumber);

  return { type: "album" as const, album, tracks, isPartial: tracks.length < album.trackCount };
}
