import { ArtistChips } from "#components/artist-chips";
import { Chip } from "#components/chip";
import { Detail } from "#components/detail";
import { ContentPane, Layout } from "#components/layout";
import { PlatformLinks } from "#components/platform-links";
import { SaveButton } from "#components/save-button";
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

export function TrackPage({ track, artists, playback, accentColor }: TrackData) {
  // a single has no album page of its own, so its track page stands in for it
  const isSingle = isSingleRelease(track.collectionName, track.trackCount);

  return (
    <Layout
      title={track.trackName}
      titleVt={isSingle ? `album-${track.collectionId}` : undefined}
      accentColor={accentColor}
      playback={playback}
      artwork={{
        src: getBigItunesArtwork(track),
        alt: `${track.collectionName} album cover`,
        vt: isSingle ? `album-artwork-${track.collectionId}` : undefined,
      }}
      leading={
        <div className="flex min-w-0 flex-col gap-3 lg:mb-32">
          <SaveButton
            entry={{
              id: track.trackId,
              kind: "track",
              title: track.trackName,
              subtitle: track.artistName,
              artwork: track.artworkUrl60,
            }}
          />

          <ArtistChips credit={track.artistName} artists={artists} />

          <PlatformLinks links={trackLinks(track)} />
        </div>
      }
      trailing={
        <ContentPane label="Track details" className="pb-32">
          {!isSingle && (
            <>
              <h2 className="section-divider">from the album</h2>
              <Chip
                to="/$itunesId"
                params={{ itunesId: encodeItunesId(track.collectionId) }}
                artwork={track.artworkUrl60}
                vt={{
                  title: `album-${track.collectionId}`,
                  img: `album-artwork-${track.collectionId}`,
                }}
              >
                {track.collectionName}
              </Chip>
            </>
          )}

          <h2>track details</h2>
          <dl>
            <Detail label="released">
              {new Date(track.releaseDate).toLocaleDateString("en", { dateStyle: "long" })}
            </Detail>
            {Number.isFinite(track.trackTimeMillis) && (
              <Detail label="duration">{formatMillis(track.trackTimeMillis)}</Detail>
            )}
            <Detail
              label={
                <span
                  className="cursor-help"
                  title="this genre comes from itunes and is often vague or non-specific"
                >
                  genre
                </span>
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
            {track.trackExplicitness === "explicit" && <Detail label="content">explicit</Detail>}
          </dl>
        </ContentPane>
      }
    />
  );
}
