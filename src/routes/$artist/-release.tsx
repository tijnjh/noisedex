import { LoadingPage } from "#components/status-page";
import * as $itunes from "#lib/api/platforms/itunes";
import { parseIdSegment } from "#lib/api/platforms/itunes-data";
import {
  albumParams,
  artistParams,
  musicPath,
  trackParams,
  type MusicParams,
} from "#lib/music-links";
import type { PageAccent } from "#lib/page-accent";
import { isSingleRelease } from "#lib/release-type";
import { AlbumPage, albumHead, loadAlbum } from "./-album";
import { ArtistPage, artistHead, loadArtist } from "./-artist";
import { TrackPage, trackHead, loadTrack } from "./-track";
import { notFound, redirect } from "@tanstack/react-router";

type Music = NonNullable<Awaited<ReturnType<typeof $itunes.getMusic>>>;

export const pendingMusicPage = () => <LoadingPage label="Loading music" />;

function canonicalParams(music: Music): MusicParams {
  switch (music.type) {
    case "artist":
      return artistParams(music.artist);

    case "album": {
      const { album, tracks } = music;

      // a single is just its one track, so that's where it lives
      if (isSingleRelease(album.collectionName, tracks.length)) {
        return trackParams(tracks[0]);
      }

      return albumParams(album);
    }

    case "track":
      return trackParams(music.track);
  }
}

// a bare id (like a saved entry's) loads the same music again after redirecting
let lastMusic: { id: number; music: Promise<Music | undefined> } | undefined;

function getMusic(id: number) {
  if (import.meta.env.SSR) return $itunes.getMusic(id);

  if (lastMusic?.id !== id) {
    const entry = { id, music: $itunes.getMusic(id) };
    entry.music.catch(() => {
      if (lastMusic === entry) lastMusic = undefined;
    });
    lastMusic = entry;
  }

  return lastMusic.music;
}

export async function loadMusic(params: MusicParams) {
  const id = parseIdSegment(params.release ?? params.artist);
  if (id === undefined) throw notFound();

  const music = await getMusic(id);
  if (!music) throw notFound();

  const canonical = canonicalParams(music);

  // a wrong or missing name or artist goes to the proper url
  if (params.artist !== canonical.artist || params.release !== canonical.release) {
    throw canonical.release
      ? redirect({
          to: "/$artist/$release",
          params: { artist: canonical.artist, release: canonical.release },
          replace: true,
          statusCode: 301,
        })
      : redirect({
          to: "/$artist",
          params: { artist: canonical.artist },
          search: true,
          replace: true,
          statusCode: 301,
        });
  }

  const path = musicPath(canonical);

  switch (music.type) {
    case "artist":
      return page("artist", loadArtist(music), path);
    case "album":
      return page("album", loadAlbum(music), path);
    case "track":
      return page("track", loadTrack(music), path);
  }
}

// lifts the accent to the top, where usePageAccent looks for it
function page<Type extends string, Data extends { accent: PageAccent }>(
  type: Type,
  data: Data,
  path: string,
) {
  return { type, accent: data.accent, data: { ...data, path } };
}

type MusicData = Awaited<ReturnType<typeof loadMusic>>;

export function musicHead(music: MusicData | undefined) {
  switch (music?.type) {
    case "artist":
      return artistHead(music.data);
    case "album":
      return albumHead(music.data);
    case "track":
      return trackHead(music.data);
    default:
      return {};
  }
}

export function MusicPage({ music }: { music: MusicData }) {
  switch (music.type) {
    case "artist":
      return <ArtistPage {...music.data} />;
    case "album":
      return <AlbumPage {...music.data} />;
    case "track":
      return <TrackPage {...music.data} />;
  }
}
