import { ArtistChips } from "#components/artist-chips";
import { AsyncContent } from "#components/async-content";
import { Chip } from "#components/chip";
import { Detail } from "#components/detail";
import { ContentPane, Layout } from "#components/layout";
import { PlatformLinks } from "#components/platform-links";
import { PlayAction } from "#components/play-action";
import { SaveButton } from "#components/save-button";
import { ExplicitBadge, TrackRow } from "#components/track-row";
import { usePopover } from "#hooks/use-popover";
import * as $itunes from "#lib/api/platforms/itunes";
import {
  encodeItunesId,
  getBigItunesArtwork,
  isSingleRelease,
} from "#lib/api/platforms/itunes-data";
import { resolveArtistCredit } from "#lib/artist-credit";
import { getArtworkColors } from "#lib/artwork-color";
import { siteName } from "#lib/constants";
import { absoluteUrl, musicHead } from "#lib/head";
import { trackLinks } from "#lib/platform-links";
import { itunesPlayback } from "#lib/playback";
import { formatMillis, isoDuration } from "#lib/utils";
import { Link } from "@tanstack/react-router";
import type { ResultMusicTrack } from "itunes-store-api";

type TrackData = ReturnType<typeof loadTrack>;

export function loadTrack({ track }: { track: ResultMusicTrack }) {
  const colors = getArtworkColors({ data: track.artworkUrl100 }).catch(() => undefined);

  return {
    track,
    artists: resolveArtistCredit(track.artistName, track.artistId),
    playback: track.previewUrl
      ? { track: itunesPlayback(track), note: "30 second preview" }
      : undefined,
    // the album's tracklist, for the tracks around this one
    albumTracks: $itunes
      .getMusic(track.collectionId)
      .then((music) => (music?.type === "album" ? music.tracks : []))
      .catch(() => []),
    accentColor: colors.then((c) => c?.accent),
    backgroundColor: colors.then((c) => c?.background),
    middleColor: colors.then((c) => c?.middle),
  };
}

export function trackHead({ track }: TrackData) {
  const artwork = getBigItunesArtwork(track);

  return musicHead({
    title: `${track.trackName} by ${track.artistName}`,
    description: `Explore ${track.trackName} by ${track.artistName} from ${track.collectionName}: release date, genre, and listening links on ${siteName}.`,
    path: `/${encodeItunesId(track.trackId)}`,
    artwork,
    type: "music.song",
    jsonLd: {
      "@type": "MusicRecording",
      name: track.trackName,
      byArtist: { "@type": "MusicGroup", name: track.artistName },
      inAlbum: {
        "@type": "MusicAlbum",
        name: track.collectionName,
        url: absoluteUrl(`/${encodeItunesId(track.collectionId)}`),
      },
      datePublished: track.releaseDate,
      genre: track.primaryGenreName,
      image: artwork,
      duration: isoDuration(track.trackTimeMillis),
    },
  });
}

export function TrackPage({ track, artists, playback, albumTracks, accentColor }: TrackData) {
  // a single has no album page of its own, so its track page stands in for it
  const isSingle = isSingleRelease(track.collectionName, track.trackCount);

  const genrePopover = usePopover(
    <p>this genre comes from itunes and is often vague or non-specific</p>,
  );

  return (
    <Layout
      title={track.trackName}
      titleVt={isSingle ? `album-${track.collectionId}` : undefined}
      accentColor={accentColor}
      artwork={{
        src: getBigItunesArtwork(track),
        alt: `${track.collectionName} album cover`,
        vt: isSingle ? `album-artwork-${track.collectionId}` : undefined,
      }}
      leading={
        <div className="flex min-w-0 flex-col gap-6 lg:mb-32">
          <ArtistChips credit={track.artistName} artists={artists} />

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              <PlayAction playback={playback} accentColor={accentColor} />
              <SaveButton
                entry={{
                  id: track.trackId,
                  kind: "track",
                  title: track.trackName,
                  subtitle: track.artistName,
                  artwork: track.artworkUrl60,
                }}
              />
            </div>
            <PlatformLinks iconOnly links={trackLinks(track)} />
          </div>
        </div>
      }
      trailing={
        <ContentPane label="Track details" className="pb-32">
          <h2 className="section-divider">track details</h2>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)]">
            <Detail label="released">
              {new Date(track.releaseDate).toLocaleDateString("en", { dateStyle: "long" })}
            </Detail>
            {Number.isFinite(track.trackTimeMillis) && (
              <Detail label="duration">{formatMillis(track.trackTimeMillis)}</Detail>
            )}
            <Detail
              label={
                <button
                  {...genrePopover}
                  type="button"
                  // touch has no hover, so a tap opens it too
                  onClick={(event) => genrePopover.onMouseEnter(event, true)}
                  className="cursor-help underline decoration-dotted underline-offset-4"
                >
                  genre
                </button>
              }
              className="wrap-anywhere capitalize"
            >
              {track.primaryGenreName}
            </Detail>
            {!isSingle && (
              <Detail label="track">
                {track.trackNumber} of {track.trackCount}
              </Detail>
            )}
            {track.discCount > 1 && (
              <Detail label="disc">
                {track.discNumber} of {track.discCount}
              </Detail>
            )}
            {track.trackExplicitness === "explicit" && (
              <Detail label="content" className="flex items-center justify-end gap-2">
                <ExplicitBadge />
                explicit
              </Detail>
            )}
          </dl>

          {!isSingle && (
            <>
              <h2 className="mt-6 section-divider">from the album</h2>
              <Chip
                to="/$itunesId"
                params={{ itunesId: encodeItunesId(track.collectionId) }}
                artwork={track.artworkUrl60}
                subtitle={`${track.trackCount} ${track.trackCount === 1 ? "track" : "tracks"}`}
                vt={{
                  title: `album-${track.collectionId}`,
                  img: `album-artwork-${track.collectionId}`,
                }}
              >
                {track.collectionName}
              </Chip>

              <AsyncContent
                promise={albumTracks}
                sample={sampleNeighbors(track)}
                label="Loading album tracks"
              >
                {(tracks) => <NearbyTracks tracks={tracks} current={track} />}
              </AsyncContent>
            </>
          )}
        </ContentPane>
      }
    />
  );
}

// stand-ins with unique ids, shaped like the rows they load into
function sampleNeighbors(track: ResultMusicTrack): ResultMusicTrack[] {
  return [1, 2, 3].map((offset) => ({
    ...track,
    trackId: -offset,
    trackNumber: offset,
  }));
}

// a couple of tracks either side of this one, so the next listen is one click away
function NearbyTracks({
  tracks,
  current,
}: {
  tracks: ResultMusicTrack[];
  current: ResultMusicTrack;
}) {
  const index = tracks.findIndex((track) => track.trackId === current.trackId);
  if (index === -1) return;

  const start = Math.max(0, Math.min(index - 2, tracks.length - 5));
  const nearby = tracks.slice(start, start + 5);
  const before = start;
  const after = tracks.length - start - nearby.length;

  return (
    <div className="flex flex-col gap-3">
      {before > 0 && <HiddenTracks albumId={current.collectionId} count={before} label="earlier" />}
      {nearby.map((track) => (
        <TrackRow key={track.trackId} track={track} current={track.trackId === current.trackId} />
      ))}
      {after > 0 && <HiddenTracks albumId={current.collectionId} count={after} label="more" />}
    </div>
  );
}

// stands in for the tracks cut from either end, and opens the full album
function HiddenTracks({
  albumId,
  count,
  label,
}: {
  albumId: number;
  count: number;
  label: "earlier" | "more";
}) {
  return (
    <Link
      to="/$itunesId"
      params={{ itunesId: encodeItunesId(albumId) }}
      className="btn border-dashed bg-transparent text-sm opacity-70 hover:opacity-100"
    >
      <span aria-hidden="true">⋯</span>
      {count} {label} {count === 1 ? "track" : "tracks"}
    </Link>
  );
}
