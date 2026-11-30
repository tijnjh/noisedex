import { AsyncContent } from "#components/async-content";
import { ArtistChip } from "#components/artist-chips";
import { Chip } from "#components/chip";
import { GenreChip } from "#components/genre-chip";
import { ContentPane, Layout } from "#components/layout";
import { MusicChip } from "#components/music-chip";
import { PlayAction } from "#components/play-action";
import { PlatformLinks } from "#components/platform-links";
import { SaveButton } from "#components/save-button";
import { Section } from "#components/section";
import { WikipediaDescription } from "#components/wikipedia-description";
import * as $everynoise from "#lib/api/platforms/everynoise";
import * as $itunes from "#lib/api/platforms/itunes";
import { genreNameToSlug, type Genre } from "#lib/api/platforms/everynoise-data";
import {
  encodeItunesId,
  getReleaseType,
  releaseTypeLabels,
  matchesReleaseFilter,
  releaseFilters,
} from "#lib/api/platforms/itunes-data";
import * as $wikipedia from "#lib/api/platforms/wikipedia";
import type { WikipediaSummary } from "#lib/api/platforms/wikipedia";
import { findCollaborators, firstCreditedIds, type Collaborator } from "#lib/collaborators";
import { siteName } from "#lib/constants";
import { pageHead } from "#lib/head";
import { artistLinks } from "#lib/platform-links";
import { previewPlayback } from "#lib/playback";
import { buildReleaseTimeline } from "#lib/release-timeline";
import { getRouteApi } from "@tanstack/react-router";
import { hapticTrigger } from "ios-haptics";
import type { ResultAlbum, ResultMusicArtist, ResultMusicTrack } from "itunes-store-api";
import { Collapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { TextMorph } from "torph/react";

const musicRoute = getRouteApi("/$itunesId/");

const releaseFilterLabels = { All: "all", LPs: "LPs", EPs: "EPs", Singles: "singles" } as const;

type ArtistData = ReturnType<typeof loadArtist>;

interface ArtistGenres {
  // everynoise genres, with a color and a preview
  colored: Genre[];
  // wikipedia and itunes genres everynoise doesn't already list
  plain: string[];
}

const sampleGenres: ArtistGenres = {
  colored: ["alternative rock", "indie rock"].map((genreName) => ({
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
}: {
  artist: ResultMusicArtist;
  albums: ResultAlbum[];
  tracks: ResultMusicTrack[];
}) {
  const everynoiseArtist = $everynoise
    .getArtistByName({ data: artist.artistName })
    .catch(() => undefined);

  const releases = [...albums, ...tracks];

  const roughCollaborators = findCollaborators(artist, releases);

  const wikipedia = $wikipedia.enrichWithGenres(
    $wikipedia.getArtistByName({ data: artist.artistName }),
  );

  return {
    artist,
    albums,
    roughCollaborators,
    collaborators: $itunes.getArtistNames(firstCreditedIds(artist, releases)).then(
      (names) => findCollaborators(artist, releases, names),
      () => roughCollaborators,
    ),
    wikipedia,
    // every source's genres in one list, everynoise first since it has colors and previews
    genres: Promise.all([everynoiseArtist, wikipedia.genres]).then(
      ([everynoise, wikipediaGenres]): ArtistGenres => {
        const colored = everynoise?.genres ?? [];
        const seen = new Set(colored.map((genre) => genre.genreName.toLowerCase()));
        const plain = [...wikipediaGenres, artist.primaryGenreName].filter(
          (name): name is string => {
            const key = name?.toLowerCase();
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
          },
        );
        return { colored, plain };
      },
    ),
    accentColor: everynoiseArtist.then((artist) => artist?.style.color),
    playback: everynoiseArtist.then(
      (artist) =>
        artist?.preview && { track: previewPlayback(artist.preview), note: "example track" },
    ),
  };
}

export function artistHead({ artist }: ArtistData) {
  return pageHead({
    title: `${artist.artistName} discography`,
    description: `Browse albums and music genres for ${artist.artistName} on ${siteName}.`,
    path: `/${encodeItunesId(artist.artistId)}`,
  });
}

export function ArtistPage({
  artist,
  albums,
  roughCollaborators,
  collaborators,
  wikipedia,
  genres,
  accentColor,
  playback,
}: ArtistData) {
  return (
    <Layout
      title={artist.artistName}
      titleVt={`artist-${artist.artistId}`}
      accentColor={accentColor}
      portrait={
        <AsyncContent promise={wikipedia.summary} sample={samplePortrait} label="Loading photo">
          {(article) => <Portrait article={article} />}
        </AsyncContent>
      }
      leading={
        <div className="flex flex-col gap-6 lg:mb-32">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              <PlayAction playback={playback} accentColor={accentColor} />
              <SaveButton
                entry={{ id: artist.artistId, kind: "artist", title: artist.artistName }}
              />
            </div>
            <PlatformLinks iconOnly links={artistLinks(artist.artistName, artist.artistId)} />
          </div>

          {/* the photo already sits above the title */}
          <WikipediaDescription summary={wikipedia.summary} hideImage />

          <AsyncContent promise={genres} sample={sampleGenres} label="Loading artist genres">
            {(genres) => <Genres genres={genres} />}
          </AsyncContent>

          <AsyncContent
            key={artist.artistId}
            promise={collaborators}
            sample={roughCollaborators}
            label="Loading collaborators"
          >
            {(collaborators) => <Collaborators collaborators={collaborators} />}
          </AsyncContent>
        </div>
      }
      trailing={<Discography releases={albums} />}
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

function Genres({ genres }: { genres: ArtistGenres }) {
  if (!genres.colored.length && !genres.plain.length) return;

  return (
    <Section title="genres">
      <div className="cool-grid">
        {genres.colored.map((genre) => (
          <GenreChip key={genre.genreName} genre={genre} />
        ))}
        {genres.plain.map((name) => (
          <Chip
            key={name}
            className="capitalize"
            to="/genre/$slug"
            params={{ slug: genreNameToSlug(name) }}
          >
            {name}
          </Chip>
        ))}
      </div>
    </Section>
  );
}

const shownCollaborators = 24;

function Collaborators({ collaborators }: { collaborators: Collaborator[] }) {
  const [open, setOpen] = useState(false);
  const [previewHeight, setPreviewHeight] = useState<number>();
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;

    const observer = new ResizeObserver(() => setPreviewHeight(preview.offsetHeight));

    observer.observe(preview);
    return () => observer.disconnect();
  }, [collaborators]);

  if (!collaborators.length) return;

  const chips = (collaborators: Collaborator[], className?: string) => (
    <div className={cn("flex flex-wrap gap-grid-gap", className)}>
      {collaborators.map(({ name, artistId, releases }) => (
        <ArtistChip key={name} name={name} artistId={artistId} releases={releases} />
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
        className="lg:hidden"
        open={open}
        onOpenChange={setOpen}
        data-preview-collapsible
        style={{ "--preview-height": `${previewHeight ?? 0}px` } as CSSProperties}
      >
        <div ref={previewRef} aria-hidden={open || undefined} data-preview>
          {chips(collaborators.slice(0, shownCollaborators))}
        </div>

        <Collapsible.Panel data-preview-panel>{chips(collaborators)}</Collapsible.Panel>

        <Collapsible.Trigger ref={hapticTrigger} className="mt-3 btn">
          <TextMorph duration={250} ease="cubic-bezier(0.23, 1, 0.32, 1)">
            {open ? "show less" : `show all ${collaborators.length}`}
          </TextMorph>
        </Collapsible.Trigger>
      </Collapsible.Root>
    </Section>
  );
}

function Discography({ releases }: { releases: ResultAlbum[] }) {
  const { filter = "All" } = musicRoute.useSearch();
  const navigate = musicRoute.useNavigate();

  const timeline = buildReleaseTimeline(
    releases.filter((release) => matchesReleaseFilter(release.collectionName, filter)),
  );

  // one group per year, so the year can stick beside its releases
  const years: { year: number; entries: typeof timeline }[] = [];
  for (const entry of timeline) {
    if (entry.showYear) years.push({ year: entry.year, entries: [] });
    years.at(-1)?.entries.push(entry);
  }

  return (
    <ContentPane label="Release timeline">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex h-9 shrink-0 items-center text-xl font-semibold">discography</h2>

        <div role="group" aria-label="Release type" className="flex gap-3">
          {releaseFilters.map((type) => (
            <button
              key={type}
              ref={hapticTrigger}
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
                })
              }
              className={filter === type ? "btn-inverse" : "btn"}
            >
              {releaseFilterLabels[type]}
            </button>
          ))}
        </div>
      </div>

      {!timeline.length && <p role="status">no releases found</p>}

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
      <div className="h-29 shrink-0" />
    </ContentPane>
  );
}

// "album · 12 tracks"
function releaseSubtitle(release: ResultAlbum) {
  const type = releaseTypeLabels[getReleaseType(release.collectionName)];
  const count = release.trackCount;
  return count ? `${type} · ${count} ${count === 1 ? "track" : "tracks"}` : type;
}
