// builds public/artist-index from a checkout of everynoise-json:
//   node src/scripts/build-artist-index.ts ../everynoise-json
// the site reads it when itunes fails, for similar artists and for the sitemaps
import type { ArtistIndexShard, SitemapArtist } from "../lib/artist-index.ts";
import {
  artistIndexPath,
  artistShard,
  artistShardCount,
  sitemapUrlLimit,
} from "../lib/artist-index.ts";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const source = process.argv[2];
if (!source) throw new Error("usage: build-artist-index.ts <path to everynoise-json>");

interface GenrePage {
  genreName: string;
  artists: {
    spotifyId: string;
    itunesId: number | null;
    artistName: string;
    style: { fontSize: string };
  }[];
}

interface IndexedArtist {
  name: string;
  genres: { name: string; size: number }[];
}

// everynoise draws the artists that matter the most to a genre the largest, from 100% to 160%
const topSize = 120;
const middleSize = 105;

const genreFolder = path.join(source, "data-min/genres");
// itunes id -> spotify id -> artist
const candidates = new Map<number, Map<string, IndexedArtist>>();
const genreNames: string[] = [];

for (const file of (await readdir(genreFolder)).sort()) {
  const page: GenrePage = JSON.parse(await readFile(path.join(genreFolder, file), "utf8"));
  genreNames.push(page.genreName);

  for (const { spotifyId, itunesId, artistName, style } of page.artists) {
    if (!itunesId) continue;

    const sharing = candidates.get(itunesId) ?? new Map<string, IndexedArtist>();
    const artist = sharing.get(spotifyId) ?? { name: artistName, genres: [] };
    artist.genres.push({ name: page.genreName, size: parseInt(style.fontSize) });
    sharing.set(spotifyId, artist);
    candidates.set(itunesId, sharing);
  }
}

const largestSize = ({ genres }: IndexedArtist) => Math.max(...genres.map(({ size }) => size));

// itunes ids are matched by name, so different artists with one name can share an id. only the most
// prominent one counts, or the rapper logic also gets the genres of a czech rapper
const artists = new Map(
  [...candidates].map(([id, sharing]) => [
    id,
    [...sharing.values()].sort(
      (a, b) => largestSize(b) - largestSize(a) || b.genres.length - a.genres.length,
    )[0],
  ]),
);

const genreIndex = new Map(genreNames.map((name, index) => [name, index]));
const shards: ArtistIndexShard[] = Array.from({ length: artistShardCount }, () => ({}));
const ranked: { id: number; name: string; size: number; genreCount: number }[] = [];

for (const [id, { name, genres }] of artists) {
  // the genre an artist matters the most to comes first
  genres.sort((a, b) => b.size - a.size);

  const indexes = new Set(genres.map((genre) => genreIndex.get(genre.name)!));
  shards[artistShard(id)][id] = [name, ...indexes];
  ranked.push({ id, name, size: genres[0].size, genreCount: indexes.size });
}

ranked.sort((a, b) => b.size - a.size || b.genreCount - a.genreCount || a.id - b.id);

const top = ranked.filter((artist) => artist.size >= topSize).slice(0, sitemapUrlLimit);
const topIds = new Set(top.map((artist) => artist.id));

// the rest is left out: artists on the edge of a single genre, whose pages have little to show
const middle = ranked.filter(
  (artist) => !topIds.has(artist.id) && (artist.size >= middleSize || artist.genreCount > 1),
);

const sitemaps: Record<string, SitemapArtist[]> = { top: top.map(({ id, name }) => [id, name]) };
for (let start = 0; start < middle.length; start += sitemapUrlLimit) {
  sitemaps[start / sitemapUrlLimit + 1] = middle
    .slice(start, start + sitemapUrlLimit)
    .map(({ id, name }) => [id, name]);
}

const output = path.join("public", artistIndexPath);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

const write = (name: string, data: unknown) =>
  writeFile(path.join(output, `${name}.json`), JSON.stringify(data));

await write("genres", genreNames);
// an object puts number keys first, but the top artists have to come first
await write("sitemaps", ["top", ...Object.keys(sitemaps).filter((name) => name !== "top")]);
for (const [name, entries] of Object.entries(sitemaps)) await write(`sitemap-${name}`, entries);
for (const [index, shard] of shards.entries()) await write(`${index}`, shard);

console.log(
  `${artists.size} artists, ${top.length} in the top sitemap, ${middle.length} in the others`,
);
