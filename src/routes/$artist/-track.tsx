import { PlaylistIcon } from "#components/icons/PlaylistIcon";
import { ArtistChips } from "#components/artist-chips";
import { AsyncContent } from "#components/async-content";
import { Chip } from "#components/chip";
import { ContentPane, Layout } from "#components/layout";
import { PlatformLinks } from "#components/platform-links";
import { PlayAction } from "#components/play-action";
import { SaveButton } from "#components/save-button";
import { ShortUrlButton } from "#components/short-url-button";
import { ExplicitBadge, TrackRow } from "#components/track-row";
import { usePopover } from "#components/popover";
import * as $itunes from "#lib/api/platforms/itunes";
import { getBigItunesArtwork } from "#lib/api/platforms/itunes-data";
import { resolveArtistCredit } from "#lib/artist-credit";
import { absoluteUrl, musicHead } from "#lib/head";
import { musicLink, musicPath, trackAlbumParams } from "#lib/music-links";
import { artworkAccent } from "#lib/page-accent";
import { trackLinks } from "#lib/platform-links";
import { itunesPlayback } from "#lib/playback";
import { isSingleRelease } from "#lib/release-type";
import { formatMillis, isoDuration } from "#lib/utils";
import { Link } from "@tanstack/react-router";
import type { ResultMusicTrack } from "itunes-store-api";

type TrackData = ReturnType<typeof loadTrack> & { path: string };

export function loadTrack({ track }: { track: ResultMusicTrack }) {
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
    accent: artworkAccent(track.artworkUrl100),
  };
}

export async function trackHead(data: TrackData) {
  const artwork = getBigItunesArtwork(data.track);

  // only crawlers render on the server, and embeds like discord only read the head
  const albumTracks = $itunes.ssrForCrawlers() ? await data.albumTracks : [];

  return musicHead({
    title: `${data.track.trackName} by ${data.track.artistName}`,
    description: [
      `from the album ${data.track.collectionName}`,
      albumTracks
        .map(
          (t) =>
            `${t.trackNumber}. ${t.trackId === data.track.trackId ? `▶️ ${t.trackName}` : t.trackName}`,
        )
        .join("\n"),
    ]
      .filter(Boolean)
      .join("\n\n"),
    path: data.path,
    artwork,
    type: "music.song",
    jsonLd: {
      "@type": "MusicRecording",
      name: data.track.trackName,
      byArtist: { "@type": "MusicGroup", name: data.track.artistName },
      inAlbum: {
        "@type": "MusicAlbum",
        name: data.track.collectionName,
        url: absoluteUrl(musicPath(trackAlbumParams(data.track))),
      },
      datePublished: data.track.releaseDate,
      genre: data.track.primaryGenreName,
      image: artwork,
      duration: isoDuration(data.track.trackTimeMillis),
    },
  });
}

export function TrackPage({ track, artists, playback, albumTracks, path }: TrackData) {
  // a single has no album page of its own, so its track page stands in for it
  const isSingle = isSingleRelease(track.collectionName, track.trackCount);

  const genreHint = usePopover(
    <p>this genre comes from itunes and is often vague or non-specific</p>,
  );

  return (
    <Layout
      title={track.trackName}
      titleVt={isSingle ? `album-${track.collectionId}` : undefined}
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
              <PlayAction playback={playback} />
              <SaveButton
                entry={{
                  id: track.trackId,
                  kind: "track",
                  title: track.trackName,
                  subtitle: track.artistName,
                  artwork: track.artworkUrl60,
                }}
              />
              <ShortUrlButton id={track.trackId} path={path} />
            </div>
            <PlatformLinks iconOnly links={trackLinks(track)} />
          </div>
        </div>
      }
      trailing={
        <ContentPane label="Track details" className="pb-32">
          <h2 className="section-divider">track details</h2>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)]">
            <dt>released</dt>
            <dd>{new Date(track.releaseDate).toLocaleDateString("en", { dateStyle: "long" })}</dd>

            {Number.isFinite(track.trackTimeMillis) && (
              <>
                <dt>duration</dt>
                <dd>{formatMillis(track.trackTimeMillis)}</dd>
              </>
            )}

            <dt>
              <span
                {...genreHint.props}
                className="cursor-help underline decoration-dotted underline-offset-4"
              >
                genre
              </span>

              {genreHint.popover}
            </dt>
            <dd className="wrap-anywhere capitalize">{track.primaryGenreName}</dd>

            {!isSingle && (
              <>
                <dt>track</dt>
                <dd>
                  {track.trackNumber} of {track.trackCount}
                </dd>
              </>
            )}

            {track.discCount > 1 && (
              <>
                <dt>disc</dt>
                <dd>
                  {track.discNumber} of {track.discCount}
                </dd>
              </>
            )}

            {track.trackExplicitness === "explicit" && (
              <>
                <dt>content</dt>
                <dd className="flex items-center justify-end gap-2">
                  <ExplicitBadge />
                  explicit
                </dd>
              </>
            )}
          </dl>

          {!isSingle && (
            <>
              <h2 className="mt-6 section-divider">from the album</h2>
              <Chip
                {...musicLink(trackAlbumParams(track))}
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
  const after = tracks.length - start - nearby.length;

  return (
    <div className="flex flex-col gap-3">
      {start > 0 && <HiddenTracks track={current} count={start} label="earlier" />}
      {nearby.map((track) => (
        <TrackRow key={track.trackId} track={track} current={track.trackId === current.trackId} />
      ))}
      {after > 0 && <HiddenTracks track={current} count={after} label="more" />}
    </div>
  );
}

// stands in for the tracks cut from either end, and opens the full album
function HiddenTracks({
  track,
  count,
  label,
}: {
  track: ResultMusicTrack;
  count: number;
  label: "earlier" | "more";
}) {
  return (
    <Link
      {...musicLink(trackAlbumParams(track))}
      className="btn border-dashed bg-transparent text-sm opacity-70 hover:opacity-100"
    >
      <PlaylistIcon className="size-5 shrink-0" aria-hidden="true" />
      {count} {label} {count === 1 ? "track" : "tracks"}
    </Link>
  );
}
