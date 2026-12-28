import { ChevronDownIcon } from "#components/icons/ChevronDownIcon";
import { AsyncContent } from "#components/async-content";
import { ArtistLink } from "#components/artist-chips";
import { GenreList } from "#components/genre-list";
import { ContentPane, Layout, PaneTitle } from "#components/layout";
import { MusicChip } from "#components/music-chip";
import { PlayAction } from "#components/play-action";
import { PlatformLinks } from "#components/platform-links";
import { SaveButton } from "#components/save-button";
import { Section } from "#components/section";
import { WikipediaDescription } from "#components/wikipedia-description";
import { genreNameToSlug, type Genre } from "#lib/api/platforms/everynoise-data";
import { getEverynoiseArtist } from "#lib/api/platforms/artist-index";
import * as $itunes from "#lib/api/platforms/itunes";
import { getBigItunesArtwork } from "#lib/api/platforms/itunes-data";
import * as $wikipedia from "#lib/api/platforms/wikipedia";
import type { WikipediaSummary } from "#lib/api/platforms/wikipedia";
import { getCollaborators, type Collaborator } from "#lib/collaborators";
import { artistDescription } from "#lib/artist-description";
import { absoluteUrl, musicHead } from "#lib/head";
import { albumParams, musicPath } from "#lib/music-links";
import type { PageAccent } from "#lib/page-accent";
import { artistLinks } from "#lib/platform-links";
import { previewPlayback } from "#lib/playback";
import { buildReleaseTimeline } from "#lib/release-timeline";
import {
  matchesReleaseFilter,
  releaseFilterLabel,
  releaseFilters,
  releaseSubtitle,
} from "#lib/release-type";
import { getRouteApi } from "@tanstack/react-router";
import { hapticTrigger } from "ios-haptics";
import type { ResultAlbum, ResultMusicArtist, ResultMusicTrack } from "itunes-store-api";
import { Collapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import { useState } from "react";
import { TextMorph } from "torph/react";

const musicRoute = getRouteApi("/$artist/");

type ArtistData = ReturnType<typeof loadArtist> & { path: string };

interface ArtistGenres {
  // everynoise genres, with a color and a preview
  colored: Genre[];
  // wikipedia and itunes genres everynoise doesn't already list
  plain: string[];
}

// 8 genres, about the median of 30 sampled artists (they had 1 to 12), so the list mostly keeps
// the height of its skeleton
const sampleGenres: ArtistGenres = {
  colored: [
    "alternative rock",
    "indie rock",
    "art rock",
    "dream pop",
    "post-punk",
    "shoegaze",
    "noise pop",
    "permanent wave",
  ].map((genreName) => ({
    genreName,
    style: { color: "#808080" },
    preview: { url: null, title: null },
  })),
  plain: [],
};

// unawaited promises stream in after the page
export function loadArtist({
  artist,
  albums,
  tracks,
  indexedGenres,
}: {
  artist: Pick<ResultMusicArtist, "artistId" | "artistName"> & { primaryGenreName?: string };
  albums: ResultAlbum[];
  tracks: ResultMusicTrack[];
  // only set when itunes failed and the artist comes from our own index, so without releases
  indexedGenres?: string[];
}) {
  const everynoiseArtist = getEverynoiseArtist({ data: artist.artistId }).catch((error) => {
    console.error("Everynoise lookup failed", error);
    return undefined;
  });

  const wikipedia = $wikipedia.getArticle({ kind: "artist", name: artist.artistName });

  return {
    artist,
    albums,
    releasesFailed: Boolean(indexedGenres),
    isEmpty: !indexedGenres && !albums.length && !tracks.length,
    similar: everynoiseArtist.then((artist) => artist?.similar ?? []),
    collaborators: getCollaborators(artist, [...albums, ...tracks]),
    wikipedia,
    // every source's genres in one list, everynoise first since it has colors and previews
    genres: Promise.all([everynoiseArtist, wikipedia.genres]).then(
      ([everynoise, wikipediaGenres]): ArtistGenres => {
        const colored = everynoise?.genres ?? [];
        const seen = new Set(colored.map((genre) => genre.genreName.toLowerCase()));
        const plain = [
          ...(indexedGenres ?? []),
          ...wikipediaGenres,
          artist.primaryGenreName,
        ].filter((name): name is string => {
          const key = name?.toLowerCase();
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        return { colored, plain };
      },
    ),
    accent: {
      colors: everynoiseArtist.then((artist) => ({ color: artist?.color })),
    } satisfies PageAccent,
    playback: everynoiseArtist.then(
      (artist) =>
        artist?.preview && { track: previewPlayback(artist.preview), note: "example track" },
    ),
  };
}

export async function artistHead(data: ArtistData) {
  const { artist, albums, path } = data;
  const name = artist.artistName;

  // only crawlers render on the server, and embeds like discord only read the head
  const [genres, article, similar] = $itunes.ssrForCrawlers()
    ? await Promise.all([data.genres, data.wikipedia.summary, data.similar])
    : [undefined, null, []];

  // only everynoise genres surely have a page
  const mainGenre = genres?.colored[0]?.genreName;
  const genreNames = genres
    ? [...genres.colored.map((genre) => genre.genreName), ...genres.plain]
    : [];
  const image = article?.image?.src ?? (albums[0] && getBigItunesArtwork(albums[0]));

  return musicHead({
    title: `${name} discography`,
    description: artistDescription({
      name,
      genres: genreNames,
      releases: albums,
      similar: similar.map((artist) => artist.name),
    }),
    path,
    artwork: image,
    type: "profile",
    index: !data.isEmpty,
    breadcrumbs: [
      ...(mainGenre ? [{ name: mainGenre, path: `/genre/${genreNameToSlug(mainGenre)}` }] : []),
      { name, path },
    ],
    jsonLd: {
      "@type": "MusicGroup",
      name,
      genre: genreNames,
      image,
      sameAs: article?.url,
      album: albums.length
        ? albums.slice(0, 20).map((album) => ({
            "@type": "MusicAlbum",
            name: album.collectionName,
            url: absoluteUrl(musicPath(albumParams(album))),
            datePublished: album.releaseDate,
          }))
        : undefined,
    },
  });
}

export function ArtistPage({
  artist,
  albums,
  releasesFailed,
  similar,
  collaborators,
  wikipedia,
  genres,
  playback,
}: ArtistData) {
  return (
    <Layout
      title={artist.artistName}
      titleVt={`artist-${artist.artistId}`}
      portrait={
        <AsyncContent promise={wikipedia.summary} sample={samplePortrait} label="Loading photo">
          {(article) => <Portrait article={article} />}
        </AsyncContent>
      }
      leading={
        <div className="flex flex-col gap-6 lg:mb-32">
          <div className="flex flex-col gap-3">
            <div className="mb-3 flex justify-between gap-3">
              <SaveButton
                entry={{ id: artist.artistId, kind: "artist", title: artist.artistName }}
              />
              <PlayAction playback={playback} />
            </div>

            <PlatformLinks links={artistLinks(artist.artistName, artist.artistId)} />
          </div>

          <WikipediaDescription summary={wikipedia.summary} hideImage />

          <AsyncContent promise={genres} sample={sampleGenres} label="Loading artist genres">
            {(genres) => <GenreList title="genres" genres={genres.colored} names={genres.plain} />}
          </AsyncContent>

          <AsyncContent
            key={artist.artistId}
            promise={collaborators.resolved}
            sample={collaborators.rough}
            label="Loading collaborators"
          >
            {(collaborators) => <Collaborators collaborators={collaborators} />}
          </AsyncContent>

          {/* no placeholder, as artists that everynoise doesnt know have none */}
          <AsyncContent promise={similar} label="Loading similar artists">
            {(artists) =>
              artists.length > 0 && (
                <Section title="similar artists">
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {artists.map(({ artistId, name }) => (
                      <ArtistLink key={artistId} name={name} artistId={artistId} />
                    ))}
                  </div>
                </Section>
              )
            }
          </AsyncContent>
        </div>
      }
      trailing={<Discography releases={albums} failed={releasesFailed} />}
    />
  );
}

// a transparent pixel, so the loading skeleton has an image to take the shape of
const samplePortrait: WikipediaSummary = {
  title: "",
  extract: "",
  url: "",
  image: {
    src: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
    width: 1,
    height: 1,
  },
};

// the wikipedia photo, cropped square like the rest of the artwork
function Portrait({ article }: { article: WikipediaSummary | null }) {
  if (!article?.image) return;

  return (
    <img
      src={article.image.src}
      alt={article.title}
      width={article.image.width}
      height={article.image.height}
      decoding="async"
      className="size-30 object-cover object-[50%_25%] md:size-36"
    />
  );
}

const shownCollaborators = 24;

function Collaborators({ collaborators }: { collaborators: Collaborator[] }) {
  const [open, setOpen] = useState(false);

  if (!collaborators.length) return;

  const chips = (collaborators: Collaborator[], className?: string) => (
    // ordered by shared releases, but the count itself isn't shown
    <div className={cn("flex flex-wrap gap-x-4 gap-y-2", className)}>
      {collaborators.map(({ name, artistId }) => (
        <ArtistLink key={name} name={name} artistId={artistId} />
      ))}
    </div>
  );

  if (collaborators.length <= shownCollaborators) {
    return <Section title="collabed with">{chips(collaborators)}</Section>;
  }

  return (
    <Section title="collabed with">
      {/* desktop has room for everyone, phones get a toggle */}
      {chips(collaborators, "max-lg:hidden")}

      <Collapsible.Root
        className="flex flex-col gap-grid-gap lg:hidden"
        open={open}
        onOpenChange={setOpen}
      >
        {chips(collaborators.slice(0, shownCollaborators))}

        <Collapsible.Panel data-collapsible-panel>
          {chips(collaborators.slice(shownCollaborators))}
        </Collapsible.Panel>

        <Collapsible.Trigger ref={hapticTrigger} data-cuelume-toggle className="btn self-start">
          <ChevronDownIcon
            className={cn(
              "size-5 shrink-0 transition-transform duration-200 ease-out",
              open && "rotate-180",
            )}
            aria-hidden="true"
          />
          <TextMorph duration={250} ease="cubic-bezier(0.23, 1, 0.32, 1)">
            {open ? "show less" : `show all ${collaborators.length}`}
          </TextMorph>
        </Collapsible.Trigger>
      </Collapsible.Root>
    </Section>
  );
}

function Discography({ releases, failed }: { releases: ResultAlbum[]; failed: boolean }) {
  const { filter = "All" } = musicRoute.useSearch();
  const navigate = musicRoute.useNavigate();

  const years = buildReleaseTimeline(
    releases.filter((release) => matchesReleaseFilter(release.collectionName, filter)),
  );

  return (
    <ContentPane label="Release timeline" className="pb-32">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PaneTitle>discography</PaneTitle>

        <div role="group" aria-label="Release type" className="flex gap-3">
          {releaseFilters.map((type) => (
            <button
              key={type}
              ref={hapticTrigger}
              data-cuelume-select
              type="button"
              aria-pressed={filter === type}
              onClick={() =>
                navigate({
                  search: (previous) => ({
                    ...previous,
                    filter: type === "All" ? undefined : type,
                  }),
                  replace: true,
                  resetScroll: false,
                  // a filter answers at once: no page fade, which also ate the clicks during it
                  viewTransition: false,
                })
              }
              className={filter === type ? "btn-inverse" : "btn"}
            >
              {releaseFilterLabel(type)}
            </button>
          ))}
        </div>
      </div>

      {!years.length && (
        <p role="status">
          {failed ? "the releases did not load. try again in a moment" : "no releases found"}
        </p>
      )}

      {years.map(({ year, entries }) => (
        <section
          key={year}
          aria-label={`${year}`}
          className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 border-t border-zinc-950-50/20 pt-3 max-sm:grid-cols-1"
        >
          <h3 className="sticky top-0 flex h-12 items-center self-start text-xl font-semibold tabular-nums max-sm:static max-sm:h-9">
            {year}
          </h3>

          <div className="flex min-w-0 flex-col gap-3">
            {entries.map(({ release, month, dateTime }) => (
              <div
                key={release.collectionId}
                className="grid min-w-0 grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-3"
              >
                <MusicChip music={release} subtitle={releaseSubtitle(release)} />
                <span className="text-right font-mono text-sm opacity-50">
                  {month && <time dateTime={dateTime}>{month}</time>}
                </span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </ContentPane>
  );
}
