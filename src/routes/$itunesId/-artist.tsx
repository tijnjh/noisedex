import { AsyncContent } from "#components/async-content";
import { ArtistChip } from "#components/artist-chips";
import { GenreChip } from "#components/genre-chip";
import { GenreList } from "#components/genre-list";
import { ContentPane, Layout } from "#components/layout";
import { MusicChip } from "#components/music-chip";
import { PlatformLinks } from "#components/platform-links";
import { SaveButton } from "#components/save-button";
import { Section } from "#components/section";
import { WikipediaDescription } from "#components/wikipedia-description";
import * as $everynoise from "#lib/api/platforms/everynoise";
import * as $itunes from "#lib/api/platforms/itunes";
import type { Genre } from "#lib/api/platforms/everynoise-data";
import {
  encodeItunesId,
  matchesReleaseFilter,
  releaseFilters,
} from "#lib/api/platforms/itunes-data";
import * as $wikipedia from "#lib/api/platforms/wikipedia";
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
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { TextMorph } from "torph/react";

const musicRoute = getRouteApi("/$itunesId/");

const releaseFilterLabels = { All: "all", LPs: "LPs", EPs: "EPs", Singles: "singles" } as const;

type ArtistData = ReturnType<typeof loadArtist>;

const sampleGenres: Genre[] = ["alternative rock", "indie rock"].map((genreName) => ({
  genreName,
  style: { color: "#808080" },
  preview: { url: null, title: null },
}));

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

  return {
    artist,
    albums,
    roughCollaborators,
    collaborators: $itunes.getArtistNames(firstCreditedIds(artist, releases)).then(
      (names) => findCollaborators(artist, releases, names),
      () => roughCollaborators,
    ),
    wikipedia: $wikipedia.enrichWithGenres($wikipedia.getArtistByName({ data: artist.artistName })),
    everynoiseArtist,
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
  everynoiseArtist,
  accentColor,
  playback,
}: ArtistData) {
  return (
    <Layout
      title={artist.artistName}
      titleVt={`artist-${artist.artistId}`}
      accentColor={accentColor}
      playback={playback}
      leading={
        <>
          <SaveButton entry={{ id: artist.artistId, kind: "artist", title: artist.artistName }} />

          <PlatformLinks links={artistLinks(artist.artistName, artist.artistId)} />

          <WikipediaDescription {...wikipedia} />

          <AsyncContent<{ genres: Genre[] } | undefined>
            promise={everynoiseArtist}
            sample={{ genres: sampleGenres }}
            label="Loading artist genres"
          >
            {(result) =>
              !!result?.genres.length && (
                <Section title="genres this artist is in">
                  <div className="cool-grid">
                    {result.genres.map((genre) => (
                      <GenreChip key={genre.genreName} genre={genre} />
                    ))}
                  </div>
                </Section>
              )
            }
          </AsyncContent>

          {artist.primaryGenreName && (
            <GenreList
              title="itunes genre"
              names={[artist.primaryGenreName]}
              className={roughCollaborators.length ? undefined : "lg:mb-32"}
            />
          )}

          <AsyncContent
            key={artist.artistId}
            promise={collaborators}
            sample={roughCollaborators}
            label="Loading collaborators"
          >
            {(collaborators) => (
              <Collaborators collaborators={collaborators} className="lg:mb-32" />
            )}
          </AsyncContent>
        </>
      }
      trailing={<Discography releases={albums} />}
    />
  );
}

const shownCollaborators = 24;

function Collaborators({
  collaborators,
  className,
}: {
  collaborators: Collaborator[];
  className?: string;
}) {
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
      {collaborators.map(({ name, artistId }) => (
        <ArtistChip key={name} name={name} artistId={artistId} />
      ))}
    </div>
  );

  if (collaborators.length <= shownCollaborators) {
    return (
      <Section title="collabed with" className={className}>
        {chips(collaborators)}
      </Section>
    );
  }

  return (
    <Section title="collabed with" className={className}>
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

  return (
    <ContentPane label="Release timeline">
      <h2 className="section-divider">discography</h2>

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

      {!timeline.length && <p role="status">no releases found</p>}

      {timeline.map(({ release, year, showYear, month, dateTime }) => (
        <Fragment key={release.collectionId}>
          {showYear && (
            <h2 className="flex h-9 items-center gap-3 font-semibold tabular-nums">
              {year}
              <span className="grow border-t border-zinc-950-50/20" />
            </h2>
          )}

          <div className="grid min-w-0 grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3">
            <span className="text-right font-mono text-sm opacity-50">
              {month && <time dateTime={dateTime}>{month}</time>}
            </span>
            <MusicChip music={release} />
          </div>
        </Fragment>
      ))}
      <div className="h-29 shrink-0" />
    </ContentPane>
  );
}
