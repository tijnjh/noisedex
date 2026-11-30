import { ArtistChips } from "#components/artist-chips";
import { AsyncContent } from "#components/async-content";
import { ContentPane, Layout } from "#components/layout";
import { PlatformLinks } from "#components/platform-links";
import { PlayAction } from "#components/play-action";
import { SaveButton } from "#components/save-button";
import { TrackRow } from "#components/track-row";
import { WikipediaDescription } from "#components/wikipedia-description";
import * as $fantano from "#lib/api/platforms/fantano";
import { encodeItunesId, getBigItunesArtwork } from "#lib/api/platforms/itunes-data";
import * as $wikipedia from "#lib/api/platforms/wikipedia";
import { resolveArtistCredit } from "#lib/artist-credit";
import { getArtworkColors } from "#lib/artwork-color";
import { siteName } from "#lib/constants";
import { musicHead } from "#lib/head";
import { albumLinks } from "#lib/platform-links";
import { itunesPlayback } from "#lib/playback";
import { isoDuration } from "#lib/utils";
import type { ResultAlbum, ResultMusicTrack } from "itunes-store-api";
import { Fragment } from "react";

type AlbumData = ReturnType<typeof loadAlbum>;

// unawaited promises stream in after the page
export function loadAlbum({ album, tracks }: { album: ResultAlbum; tracks: ResultMusicTrack[] }) {
  const { collectionName, artistName } = album;
  const colors = getArtworkColors({ data: album.artworkUrl100 }).catch(() => undefined);

  return {
    album,
    artists: resolveArtistCredit(album.artistName, album.artistId),
    tracks,
    // the title's play button plays the first track's preview
    playback: tracks[0]?.previewUrl
      ? { track: itunesPlayback(tracks[0]), note: "track 1" }
      : undefined,
    wikipedia: $wikipedia.enrichWithGenres(
      $wikipedia.getAlbumByName({ data: { album: collectionName, artist: artistName } }),
    ),
    accentColor: colors.then((c) => c?.accent),
    backgroundColor: colors.then((c) => c?.background),
    middleColor: colors.then((c) => c?.middle),
    fantanoReview: $fantano.getReview({ data: { album: collectionName, artist: artistName } }),
  };
}

export function albumHead({ album, tracks }: AlbumData) {
  const artwork = getBigItunesArtwork(album);

  return musicHead({
    title: `${album.collectionName} by ${album.artistName}`,
    description: `Explore ${album.collectionName} by ${album.artistName}: release date, genre, and ${tracks.length} tracks with previews on ${siteName}.`,
    path: `/${encodeItunesId(album.collectionId)}`,
    artwork,
    type: "music.album",
    jsonLd: {
      "@type": "MusicAlbum",
      name: album.collectionName,
      byArtist: { "@type": "MusicGroup", name: album.artistName },
      datePublished: album.releaseDate,
      genre: album.primaryGenreName,
      image: artwork,
      numTracks: tracks.length,
      track: tracks.map((track) => ({
        "@type": "MusicRecording",
        name: track.trackName,
        position: track.trackNumber,
        duration: isoDuration(track.trackTimeMillis),
      })),
    },
  });
}

export function AlbumPage({
  album,
  artists,
  tracks,
  playback,
  wikipedia,
  accentColor,
  fantanoReview,
}: AlbumData) {
  return (
    <Layout
      title={album.collectionName}
      titleVt={`album-${album.collectionId}`}
      accentColor={accentColor}
      artwork={{
        src: getBigItunesArtwork(album),
        alt: `${album.collectionName} album cover`,
        vt: `album-artwork-${album.collectionId}`,
      }}
      leading={
        <div className="flex flex-col gap-6 lg:mb-32">
          <ArtistChips
            credit={album.artistName}
            artists={artists}
            vt={`artist-${album.artistId}`}
          />

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              <PlayAction playback={playback} accentColor={accentColor} />
              <SaveButton
                entry={{
                  id: album.collectionId,
                  kind: "album",
                  title: album.collectionName,
                  subtitle: album.artistName,
                  artwork: album.artworkUrl60,
                }}
              />
            </div>
            <PlatformLinks iconOnly links={albumLinks(album)} />
          </div>

          <FantanoReview review={fantanoReview} />
          <WikipediaDescription {...wikipedia} />
        </div>
      }
      trailing={
        <ContentPane label="Track list" className="overflow-x-clip pb-32 lg:h-full">
          <h2 className="section-divider">tracks</h2>

          <div className="flex w-full flex-col gap-3">
            {tracks.map((track, i) => (
              <Fragment key={track.trackId}>
                {track.discCount > 1 && track.discNumber !== tracks[i - 1]?.discNumber && (
                  <h3 className="section-divider">disc {track.discNumber}</h3>
                )}
                <TrackRow track={track} />
              </Fragment>
            ))}
          </div>

          <p className="text-sm opacity-60">
            released {new Date(album.releaseDate).toLocaleDateString("en", { dateStyle: "long" })}
          </p>
        </ContentPane>
      }
    />
  );
}

function FantanoReview({ review }: { review: AlbumData["fantanoReview"] }) {
  return (
    <AsyncContent<{ excerpt: string | null; url: string } | undefined>
      promise={review}
      sample={{
        excerpt:
          "An album full of distinctive sounds and memorable moments, with plenty to discover across its tracks. Each listen reveals another detail in the music.",
        url: "https://theneedledrop.com/",
      }}
      label="Loading The Needle Drop review"
    >
      {(found) =>
        found?.excerpt ? (
          <figure className="mt-3 border-l-2 border-current/25 pl-4">
            <blockquote cite={found.url} className="inline italic">
              <p className="inline whitespace-pre-line">“{found.excerpt.trim()}”</p>
            </blockquote>
            <figcaption>
              <a
                href={found.url}
                target="_blank"
                rel="noreferrer"
                className="underline opacity-50 hover:opacity-100"
              >
                theneedledrop.com
              </a>
            </figcaption>
          </figure>
        ) : null
      }
    </AsyncContent>
  );
}
