import {
  artistIndexPath,
  artistShard,
  type ArtistIndexShard,
  type SitemapArtist,
} from "#lib/artist-index";
import { cached, day } from "#lib/cache.server";
import { nearestArtists } from "#lib/similar-artists";
import { env } from "cloudflare:workers";
import { genreNameToSlug, type Genre } from "./everynoise-data";
import { getAllGenres, getGenreBySlug } from "./everynoise.server";

async function read<T>(name: string) {
  // the binding needs a full url. production ignores the host, but the dev server blocks unknown ones
  const response = await env.ASSETS.fetch(`https://localhost${artistIndexPath}/${name}.json`);

  if (!response.ok) throw new Error(`artist index ${name}: ${response.status}`);
  return (await response.json()) as T;
}

const getGenreNames = cached(() => read<string[]>("genres"), day);

export const getSitemapNames = () => read<string[]>("sitemaps");

// not cached, as a sitemap is large and read a few times a day
export const getSitemapArtists = (name: string) => read<SitemapArtist[]>(`sitemap-${name}`);

// cached per artist and not per file, so the cache stays small
export const getIndexedArtist = cached(async (id: number) => {
  const entry = (await read<ArtistIndexShard>(`${artistShard(id)}`))[id];
  if (!entry) return;

  const [name, ...genres] = entry;
  const genreNames = await getGenreNames();

  return { artistId: id, artistName: name, genreNames: genres.map((index) => genreNames[index]) };
}, day);

// what everynoise knows about an artist: the genres, and the color, the preview and the neighbors on
// the page of the main genre
export const getEverynoiseArtist = cached(async (id: number) => {
  const indexed = await getIndexedArtist(id);
  if (!indexed) return;

  const [allGenres, mainGenre] = await Promise.all([
    getAllGenres(),
    getGenreBySlug(genreNameToSlug(indexed.genreNames[0])),
  ]);

  const genres = indexed.genreNames.flatMap((name): Genre[] => {
    const genre = allGenres.find(({ genreName }) => genreName === name);
    if (!genre) return [];

    const { style, preview, localizedCount } = genre;
    return [{ genreName: name, style, preview, localizedCount }];
  });

  const artists = mainGenre?.artists ?? [];
  const artist = artists.find(({ itunesId }) => itunesId === id);

  return {
    genres,
    color: artist?.style.color,
    preview: artist?.preview,
    similar: nearestArtists(id, artists),
  };
}, day);
