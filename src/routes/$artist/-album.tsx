import { ArtistChips } from "#components/artist-chips";
import { ContentPane, Layout, PaneTitle } from "#components/layout";
import { PlatformLinks } from "#components/platform-links";
import { PlayAction } from "#components/play-action";
import { SaveButton } from "#components/save-button";
import { TrackRow } from "#components/track-row";
import { WikipediaDescription } from "#components/wikipedia-description";
import { getBigItunesArtwork } from "#lib/api/platforms/itunes-data";
import * as $wikipedia from "#lib/api/platforms/wikipedia";
import { resolveArtistCredit } from "#lib/artist-credit";
import { musicHead } from "#lib/head";
import { releaseBreadcrumbs } from "#lib/music-links";
import { artworkAccent } from "#lib/page-accent";
import { albumLinks } from "#lib/platform-links";
import { itunesPlayback } from "#lib/playback";
import { formatReleaseDate, isoDuration } from "#lib/utils";
import type { ResultAlbum, ResultMusicTrack } from "itunes-store-api";
import { Fragment } from "react";

type AlbumData = ReturnType<typeof loadAlbum> & { path: string };

// unawaited promises stream in after the page
export function loadAlbum({
  album,
  tracks,
  isPartial = false,
}: {
  album: ResultAlbum;
  tracks: ResultMusicTrack[];
  // itunes failed, and the saved data misses tracks
  isPartial?: boolean;
}) {
  const { collectionName, artistName } = album;

  return {
    album,
    artists: resolveArtistCredit(album.artistName, album.artistId),
    tracks,
    isPartial,
    // the title's play button plays the first track's preview
    playback: tracks[0]?.previewUrl
      ? { track: itunesPlayback(tracks[0]), note: "track 1" }
      : undefined,
    wikipedia: $wikipedia.getArticle({ kind: "album", name: collectionName, artist: artistName }),
    accent: artworkAccent(album.artworkUrl100),
  };
}

export function albumHead({ album, tracks, isPartial, path }: AlbumData) {
  const artwork = getBigItunesArtwork(album);

  return musicHead({
    title: `${album.collectionName} by ${album.artistName}`,
    description:
      tracks.map((t) => `${t.trackNumber}. ${t.trackName}`).join("\n") ||
      `an album by ${album.artistName}, released ${formatReleaseDate(album.releaseDate)}`,
    path,
    artwork,
    type: "music.album",
    breadcrumbs: releaseBreadcrumbs(album, { name: album.collectionName, path }),
    jsonLd: {
      "@type": "MusicAlbum",
      name: album.collectionName,
      byArtist: { "@type": "MusicGroup", name: album.artistName },
      datePublished: album.releaseDate,
      genre: album.primaryGenreName,
      image: artwork,
      numTracks: isPartial ? album.trackCount : tracks.length,
      track: tracks.map((track) => ({
        "@type": "MusicRecording",
        name: track.trackName,
        position: track.trackNumber,
        duration: isoDuration(track.trackTimeMillis),
      })),
    },
  });
}

export function AlbumPage({ album, artists, tracks, isPartial, playback, wikipedia }: AlbumData) {
  return (
    <Layout
      title={album.collectionName}
      titleVt={`album-${album.collectionId}`}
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
            variant="link"
          />

          <div className="flex flex-col gap-3">
            <div className="mb-3 flex justify-between gap-3">
              <SaveButton
                entry={{
                  id: album.collectionId,
                  kind: "album",
                  title: album.collectionName,
                  subtitle: album.artistName,
                  artwork: album.artworkUrl60,
                }}
              />

              <PlayAction playback={playback} />
            </div>

            <PlatformLinks links={albumLinks(album)} />
          </div>

          {/* no placeholder: most albums have no article (5 of 6 in a sample), and there it
              collapsed and pulled the tracks up */}
          <WikipediaDescription {...wikipedia} placeholder={false} />
        </div>
      }
      trailing={
        <ContentPane label="Track list" className="overflow-x-clip pb-32">
          <PaneTitle>tracks</PaneTitle>

          {isPartial ? (
            <p role="status">some tracks did not load. try again in a moment</p>
          ) : (
            !tracks.length && <p role="status">no tracks found</p>
          )}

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

          <p className="text-sm opacity-60">released {formatReleaseDate(album.releaseDate)}</p>
        </ContentPane>
      }
    />
  );
}
