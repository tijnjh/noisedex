import type { Artist, ArtistMeta, Genre, GenreMeta } from "#lib/api/platforms/everynoise-data";
import type * as catalog from "#lib/api/platforms/itunes-catalog";
import type { WikipediaSummary } from "#lib/api/platforms/wikipedia";
import type { SavedEntry } from "#lib/saved";
import type { ResultAlbum, ResultMusicArtist, ResultMusicTrack } from "itunes-store-api";
import { getDataMode, type DataMode } from "./data-mode";

// dev only: the api results in each data mode (see ./data-mode.ts). the real results go in, and
//   worst  renames and reshapes them with the values below
//   empty  leaves every list empty and every optional field out
//   one    keeps one of everything
//   huge   repeats every list up to the most its source returns
// every value is real: a name or title from itunes, everynoise or wikipedia, or the limit of a source

const artistNames = [
  "The World Is A Beautiful Place & I Am No Longer Afraid To Die",
  // the longest artist name on everynoise, and it reads like three artists
  "The Sleep Principle, ASMR Sleep Sounds, Masters of Binaurality",
  "Ø",
  // no letters, so no url slug
  "!!!",
  "Thiệu Rino",
  "貴族音樂ASMR",
  "فيروز",
  "Tyler, The Creator",
  "Academy of St. Martin in the Fields",
  "IU",
  "Sunn O)))",
  "Crosby, Stills, Nash & Young",
  "Mötley Crüe",
  "$uicideboy$",
  "Florence + The Machine",
  "Godspeed You! Black Emperor",
];

// itunes credits a cast or an orchestra as one artist
const castCredit =
  "Gavin Lee as Bert, Various Artists, Charlotte Spencer as Jane Banks, Harry Stott as Michael Banks, Laura Michelle Kelly as Mary Poppins, Melanie La Barrie as Mrs Corry & The Original London Cast of Mary Poppins";

const albumTitles = [
  'Mahler: Symphony No. 4 "The World Premier Electrical Recording of the Complete Work, 1930 " Viscount Hidemaro Konoye',
  "4",
  // sigur rós. nothing is left for the url slug
  "( )",
  "Supercalifragilisticexpialidocious - Single",
  "Ágætis byrjun",
  "Rimsky-Korsakov: Scheherazade, Op. 35 / Tchaikovsky: Capriccio Italien, Op. 45, TH 47; Overture 1812, Op. 49, TH 49 - EP",
  "初恋",
  "÷",
];

const trackTitles = [
  'Symphony No. 2 in C Minor - "Resurrection": IV. "O Röschen Rot! Der Mensch Liegt in Grösster Not!" (Sehr Feierlich Aber Schlicht) Text from Des Knaben Wunderhorn: "Urlicht"',
  "Supercalifragilisticexpialidocious",
  "4′33″",
  "강남스타일",
  "Ça plane pour moi",
  "untitled 01 | 08.19.2014.",
  "Ø",
];

// a 24 hour song by the flaming lips, a 1.3 second one by napalm death, a missing length, an hour
const durations = [86_400_000, 1_316, undefined, 3_723_000, 263_000];

const trackCounts = [142, 1, 12, 2, 200];

// the most extreme of the 6,291 everynoise genres: the longest, the shortest, and the ones with
// punctuation
const genreNames = [
  "auteur-compositeur-interprete quebecois",
  "ai",
  "progressive technical death metal",
  "preschool children's music",
  "lgbtq+ hip hop",
  "r&b",
  "pov: indie",
  "historically informed performance",
  "8d",
];

const wikipediaGenres = [
  "Post-rock",
  "emo",
  "Midwest emo",
  "Auteur-compositeur-interprète québécois",
  "Contemporary classical music",
  "Musique concrète",
  "Indie rock",
  "chamber pop",
  "Experimental",
  "Noise",
  "Ambient",
  "Shoegaze",
  "Space rock",
  "Math rock",
  "Post-hardcore",
  "Screamo",
  "Folk punk",
  "Lo-fi",
  "Neo-psychedelia",
  "Krautrock",
  "Drone",
  "Electroacoustic music",
  "Avant-garde",
  "Art rock",
  "Progressive rock",
];

// for collaborators, so there are more of them than the page shows at once
const firstNames = ["Maya", "Jo", "Aleksandra", "Kwame", "Lior", "Hikaru", "Seán", "Đặng", "Nour"];
const lastNames = ["Okafor", "Wiśniewska-Kowalczyk", "Lee", "Ó Súilleabháin", "Haddad", "Ng"];

const brokenArtwork = "https://artwork.test/missing/100x100bb.jpg";

// a 4000x1000 panorama, the shape of a band photo on wikipedia
const panorama = {
  src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='4000' height='1000'><rect width='4000' height='1000' fill='%235b6b7a'/><circle cx='2000' cy='500' r='400' fill='%23c9a66b'/></svg>",
  width: 4000,
  height: 1000,
};

const longExtract =
  "The band formed in Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, Wales, and has released music under more than a dozen names since. Its members describe their sound as somewhere between chamber music, post-rock and field recordings, and their records often run longer than an hour.\n\n" +
  "Their second album, recorded over three years in a converted chapel, was nominated for several awards and is often listed among the best records of its decade. A 24-hour live performance followed, broadcast in full on national radio.\n\n" +
  "Critics have compared them to Godspeed You! Black Emperor, Sigur Rós and Mahler, and their songs have been covered by orchestras, choirs and at least one marching band.";

const pick = <T>(pool: readonly T[], id: number) => pool[Math.abs(Math.trunc(id)) % pool.length];

// huge mode repeats the real items, with ids past every real one. links still work: the api
// looks up the real id
const copyId = (id: number, round: number) => id + round * 2 ** 32;
const realId = (id: number) => id % 2 ** 32;

const jointCredit = /\s*,\s*|\s+&\s+/;

const artistName = (id: number) => pick([...artistNames, castCredit], id);

// a solo credit gets a worst-case name, a joint one is already hard enough
const worstCredit = (id: number, credit: string) =>
  jointCredit.test(credit) ? credit : artistName(id);

function list<T>(
  items: T[],
  mode: DataMode,
  {
    worst,
    copy,
    max,
  }: { worst?: (item: T, index: number) => T; copy?: (item: T, round: number) => T; max: number },
): T[] {
  switch (mode) {
    case "worst":
      return worst ? items.map(worst) : items;
    case "empty":
      return [];
    case "one":
      return items.slice(0, 1);
    case "huge":
      if (!items.length || !copy) return items;
      return Array.from({ length: Math.max(items.length, max) }, (_, i) =>
        copy(items[i % items.length], Math.floor(i / items.length)),
      );
    default:
      return items;
  }
}

// everynoise

export function genres(all: Genre[]): Genre[] {
  const mode = getDataMode();

  // the most extreme real genres first, so they are on screen
  if (mode === "worst") {
    const extremes = genreNames.flatMap((name) => all.filter((genre) => genre.genreName === name));
    return [...extremes, ...all.filter((genre) => !genreNames.includes(genre.genreName))];
  }

  // the whole catalog is already 6,291 genres
  if (mode === "huge") return all;

  return list(all, mode, { max: 0 });
}

function worstGenre(genre: Genre, index: number): Genre {
  return index < genreNames.length ? { ...genre, genreName: genreNames[index] } : genre;
}

function worstArtist(artist: Artist, index: number): Artist {
  return {
    ...artist,
    artistName: index < artistNames.length ? artistNames[index] : artist.artistName,
    // most everynoise artists arent matched to itunes yet
    itunesId: index % 3 === 1 ? null : artist.itunesId,
    preview: index % 4 === 2 ? { url: null, title: null } : artist.preview,
  };
}

const longPreview = () => ({
  title: `e.g. ${artistNames[1]} "${trackTitles[0]}"`,
});

export function genreMeta(meta: GenreMeta | undefined): GenreMeta | undefined {
  if (!meta) return meta;

  switch (getDataMode()) {
    case "worst":
      return {
        ...meta,
        genreName: genreNames[0],
        preview: { url: meta.preview?.url ?? null, ...longPreview() },
        artists: meta.artists.map(worstArtist),
        relatedGenres: meta.relatedGenres.map(worstGenre),
      };
    case "empty":
      return { ...meta, preview: undefined, links: [], artists: [], relatedGenres: [] };
    case "one":
      return {
        ...meta,
        links: meta.links?.slice(0, 1),
        artists: meta.artists.slice(0, 1),
        relatedGenres: meta.relatedGenres.slice(0, 1),
      };
    case "huge":
      // asmr has 929 artists, so a thousand is a real upper bound
      return {
        ...meta,
        artists: list(meta.artists, "huge", {
          max: 1000,
          copy: (artist, round) =>
            round ? { ...artist, spotifyId: `${artist.spotifyId}-${round}` } : artist,
        }),
      };
    default:
      return meta;
  }
}

export function similarGenres(suggestions: Genre[]): Genre[] {
  return list(suggestions, getDataMode(), { worst: worstGenre, max: 0 });
}

export function artistMeta(meta: ArtistMeta | undefined): ArtistMeta | undefined {
  if (!meta) return meta;

  switch (getDataMode()) {
    case "worst":
      return {
        ...meta,
        preview: { url: meta.preview.url, ...longPreview() },
        genres: meta.genres.map(worstGenre),
      };
    case "empty":
      return undefined;
    case "one":
      return { ...meta, genres: meta.genres.slice(0, 1) };
    default:
      return meta;
  }
}

// itunes

type Api = Pick<typeof catalog, "getMusic" | "getArtistNames" | "searchArtists" | "searchMusic">;
type Music = NonNullable<Awaited<ReturnType<Api["getMusic"]>>>;

function worstAlbum(album: ResultAlbum): ResultAlbum {
  const title = pick(albumTitles, album.collectionId);

  return {
    ...album,
    collectionName: title,
    artistName: worstCredit(album.artistId, album.artistName),
    trackCount: title.endsWith(" - Single") ? 1 : pick(trackCounts, album.collectionId),
    ...(album.collectionId % 4 === 0 && {
      artworkUrl60: brokenArtwork,
      artworkUrl100: brokenArtwork,
    }),
  };
}

function worstTrack(track: ResultMusicTrack): ResultMusicTrack {
  return {
    ...track,
    trackName: pick(trackTitles, track.trackId),
    artistName: worstCredit(track.artistId, track.artistName),
    collectionName: pick(albumTitles, track.collectionId),
    trackTimeMillis: pick(durations, track.trackId) as number,
    trackExplicitness: track.trackId % 3 === 0 ? "explicit" : track.trackExplicitness,
    // some tracks have no preview
    previewUrl: (track.trackId % 5 === 0 ? undefined : track.previewUrl) as string,
  };
}

const copyAlbum = (album: ResultAlbum, round: number): ResultAlbum => ({
  ...album,
  collectionId: copyId(album.collectionId, round),
});

const copyTrack = (track: ResultMusicTrack, round: number): ResultMusicTrack => ({
  ...track,
  trackId: copyId(track.trackId, round),
});

// tracks the artist is featured on, crediting more collaborators than the page shows at once
function featuring(artist: ResultMusicArtist, template: ResultMusicTrack, count: number) {
  return Array.from({ length: count }, (_, i): ResultMusicTrack => {
    const name =
      i < artistNames.length
        ? artistNames[i]
        : `${pick(firstNames, i)} ${pick(lastNames, Math.floor(i / firstNames.length))}${i >= firstNames.length * lastNames.length ? ` ${Math.floor(i / (firstNames.length * lastNames.length)) + 1}` : ""}`;

    return {
      ...template,
      trackId: copyId(template.trackId, i + 1),
      collectionId: copyId(template.collectionId, i + 1),
      artistId: artist.artistId,
      artistName: artist.artistName,
      trackName: `${pick(trackTitles, i)} (feat. ${name})`,
    };
  });
}

function artistMusic(music: Extract<Music, { type: "artist" }>, mode: DataMode): Music {
  const { artist, albums, tracks } = music;
  const template = tracks[0];

  switch (mode) {
    case "worst": {
      const name = artistName(artist.artistId);
      // own credits follow the new name, so they dont turn into collaborators
      const credit = (text: string) => text.replace(artist.artistName, name);

      return {
        ...music,
        artist: { ...artist, artistName: name, primaryGenreName: "Original Pilipino Music" },
        albums: albums.map((album) => {
          const worst = worstAlbum(album);
          return { ...worst, artistName: credit(album.artistName) };
        }),
        tracks: [
          ...tracks.map((track) => ({ ...track, artistName: credit(track.artistName) })),
          ...(template ? featuring({ ...artist, artistName: name }, template, 61) : []),
        ],
      };
    }
    case "empty":
      return {
        ...music,
        artist: { ...artist, primaryGenreName: undefined },
        albums: [],
        tracks: [],
      };
    case "one":
      return { ...music, albums: albums.slice(0, 1), tracks: tracks.slice(0, 1) };
    case "huge":
      // itunes returns at most 200 releases
      return {
        ...music,
        albums: list(albums, mode, { max: 200, copy: copyAlbum }),
        tracks: template ? featuring(artist, template, 300) : tracks,
      };
    default:
      return music;
  }
}

function albumMusic(music: Extract<Music, { type: "album" }>, mode: DataMode): Music {
  const { album, tracks } = music;

  switch (mode) {
    case "worst": {
      const worst = worstAlbum(album);
      const discSize = Math.ceil(tracks.length / 3);

      // three discs, the last one numbered into the hundreds like a box set
      const numbered = tracks.map((track, i) => {
        const discNumber = Math.floor(i / discSize) + 1;
        return {
          ...worstTrack(track),
          collectionName: worst.collectionName,
          discCount: 3,
          discNumber,
          trackNumber: (i % discSize) + (discNumber === 3 ? 99 : 1),
        };
      });

      return {
        ...music,
        album: { ...worst, artistName: castCredit, trackCount: 142 },
        // itunes counts the tracks per disc, so a disc that goes into the hundreds counts that high
        tracks: numbered.map((track) => ({
          ...track,
          trackCount: Math.max(
            ...numbered
              .filter((other) => other.discNumber === track.discNumber)
              .map((other) => other.trackNumber),
          ),
        })),
      };
    }
    case "empty":
      return { ...music, tracks: [] };
    case "one":
      return { ...music, album: { ...album, trackCount: 1 }, tracks: tracks.slice(0, 1) };
    case "huge":
      return {
        ...music,
        album: { ...album, trackCount: 200 },
        tracks: list(tracks, mode, {
          max: 200,
          copy: (track, round) => copyTrack(track, round),
        }).map((track, i, all) => ({
          ...track,
          trackNumber: i + 1,
          trackCount: all.length,
          discNumber: 1,
          discCount: 1,
        })),
      };
    default:
      return music;
  }
}

function trackMusic(music: Extract<Music, { type: "track" }>, mode: DataMode): Music {
  const { track } = music;

  switch (mode) {
    case "worst":
      return {
        ...music,
        track: {
          ...worstTrack(track),
          trackName: trackTitles[1],
          artistName: castCredit,
          collectionName: albumTitles[0],
          trackTimeMillis: durations[0]!,
          trackExplicitness: "explicit",
          trackCount: 142,
          trackNumber: 142,
          discCount: 3,
          discNumber: 3,
          primaryGenreName: "Original Pilipino Music",
          artworkUrl30: brokenArtwork,
          artworkUrl60: brokenArtwork,
          artworkUrl100: brokenArtwork,
        },
      };
    case "empty":
      return {
        ...music,
        track: {
          ...track,
          previewUrl: undefined as unknown as string,
          trackTimeMillis: undefined as unknown as number,
        },
      };
    case "one":
      return { ...music, track: { ...track, trackCount: 1, trackNumber: 1, discCount: 1 } };
    default:
      return music;
  }
}

function musicFor(music: Music, mode: DataMode): Music {
  switch (music.type) {
    case "artist":
      return artistMusic(music, mode);
    case "album":
      return albumMusic(music, mode);
    case "track":
      return trackMusic(music, mode);
  }
}

export function itunes(api: Api): Api {
  return {
    async getMusic(id, country) {
      const music = await api.getMusic(realId(id), country);
      return music && musicFor(music, getDataMode());
    },

    async getArtistNames(ids, country) {
      // the names of the renamed artists, so joint credits still split where they did
      return getDataMode() === "worst" ? ids.map(artistName) : api.getArtistNames(ids, country);
    },

    async searchArtists(name, country) {
      return list(await api.searchArtists(name, country), getDataMode(), {
        max: 25,
        worst: (artist) => ({ ...artist, artistName: artistName(artist.artistId) }),
        copy: (artist, round) => ({ ...artist, artistId: copyId(artist.artistId, round) }),
      });
    },

    async searchMusic(term, country) {
      const mode = getDataMode();
      const { albums, tracks } = await api.searchMusic(term, country);

      // a search with several same-named artists returns up to 200 albums for each
      return {
        albums: list(albums, mode, { max: 400, worst: worstAlbum, copy: copyAlbum }),
        tracks: list(tracks, mode, { max: 25, worst: worstTrack, copy: copyTrack }),
      };
    },
  };
}

// wikipedia

export function wikipediaSummary(
  summary: WikipediaSummary | null,
  kind: string,
): WikipediaSummary | null {
  switch (getDataMode()) {
    case "worst":
      return {
        title: summary?.title ?? artistNames[0],
        extract: longExtract,
        url: summary?.url ?? "https://en.wikipedia.org/",
        image: kind === "artist" ? panorama : undefined,
      };
    case "empty":
      return null;
    case "one":
      return summary && { ...summary, extract: `${summary.extract.split(". ")[0]}.` };
    case "huge":
      return summary && { ...summary, extract: Array(5).fill(longExtract).join("\n\n") };
    default:
      return summary;
  }
}

export function wikipediaGenreNames(names: string[]): string[] {
  const mode = getDataMode();

  if (mode === "worst") return wikipediaGenres;
  if (mode === "huge") return [...wikipediaGenres, ...genreNames, ...names];

  return list(names, mode, { max: 0 });
}

// saved for later, a separate list per mode

const savedWorst = (): Omit<SavedEntry, "savedAt">[] => [
  {
    id: 1440486102,
    kind: "track",
    title: "Supercalifragilisticexpialidocious",
    subtitle: castCredit,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/f2/96/61/f296613e-524f-4dfa-2df6-4e20f05f18aa/00050086139170.rgb.jpg/60x60bb.jpg",
  },
  { id: 463327806, kind: "artist", title: artistNames[0] },
  {
    id: 1448737462,
    kind: "album",
    title: "( )",
    subtitle: "Sigur Rós",
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/64/be/7a/64be7a82-8d5a-d9a2-91b9-fc8ca608be5c/190296913341.jpg/60x60bb.jpg",
  },
  {
    id: 1443298913,
    kind: "album",
    title: "Mary Poppins (Motion Picture Soundtrack) [Walt Disney Records: The Legacy Collection]",
    subtitle: "The Sherman Brothers, Julie Andrews, Dick Van Dyke & Irwin Kostal",
    artwork: brokenArtwork,
  },
  { id: 73720797, kind: "artist", title: "Sigur Rós" },
  {
    id: 626204707,
    kind: "album",
    title: "4 (Expanded Edition)",
    subtitle: "Beyoncé",
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/c9/6b/3f/c96b3ff3-9cf6-4ce6-05aa-9f11474bd569/886443938373.jpg/60x60bb.jpg",
  },
];

export function savedSeed(mode: DataMode): SavedEntry[] {
  const now = Date.now();
  const entries = list(savedWorst(), mode === "worst" ? "demo" : mode, {
    max: 1000,
    copy: (entry, round) => ({ ...entry, id: copyId(entry.id, round) }),
  });

  return entries.map((entry, i) => ({ ...entry, savedAt: now - i }));
}

const savedAtoms = new Map<DataMode, unknown>();

// the demo list is the real one, every other mode starts from its seed
export function savedAtomFor<A>(demo: A, create: (key: string, seed: SavedEntry[]) => A): A {
  const mode = getDataMode();
  if (mode === "demo") return demo;

  if (!savedAtoms.has(mode)) savedAtoms.set(mode, create(savedKey(mode), savedSeed(mode)));
  return savedAtoms.get(mode) as A;
}

export const savedKey = (mode: DataMode) => `saved-for-later:${mode}`;
