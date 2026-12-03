import { LoadingPage } from "#components/status-page";
import * as $itunes from "#lib/api/platforms/itunes";
import {
  idSegment,
  parseIdSegment,
  trimItunesCollectionPostfix,
} from "#lib/api/platforms/itunes-data";
import type { PageAccent } from "#lib/page-accent";
import { isSingleRelease } from "#lib/release-type";
import { AlbumPage, albumHead, loadAlbum } from "./-album";
import { ArtistPage, artistHead, loadArtist } from "./-artist";
import { TrackPage, trackHead, loadTrack } from "./-track";
import { notFound, redirect } from "@tanstack/react-router";

// artists live at /<artist>, their albums and tracks at /<artist>/<album or track>, and every
// segment is "<id>:<name>" where only the id counts
type MusicParams = { artist: string; release?: string };

type Music = NonNullable<Awaited<ReturnType<typeof $itunes.getMusic>>>;

// compilations often have no artist id, so they go without the artist segment
type Credit = { artistId?: number; artistName: string };

export const pendingMusicPage = () => <LoadingPage label="Loading music" />;

function canonicalParams(music: Music): MusicParams {
  const under = (credit: Credit, release: string): MusicParams =>
    credit.artistId
      ? { artist: idSegment(credit.artistId, credit.artistName), release }
      : { artist: release };

  switch (music.type) {
    case "artist":
      return { artist: idSegment(music.artist.artistId, music.artist.artistName) };

    case "album": {
      const { album, tracks } = music;

      // a single is just its one track, so that's where it lives
      if (isSingleRelease(album.collectionName, tracks.length)) {
        return under(tracks[0], idSegment(tracks[0].trackId, tracks[0].trackName));
      }

      return under(
        album,
        idSegment(album.collectionId, trimItunesCollectionPostfix(album.collectionName)),
      );
    }

    case "track":
      return under(music.track, idSegment(music.track.trackId, music.track.trackName));
  }
}

// any name is fine, but the ids have to be right and a missing name gets filled in
function isCanonical(params: MusicParams, canonical: MusicParams) {
  return (["artist", "release"] as const).every((key) => {
    if (!canonical[key] || !params[key]) return canonical[key] === params[key];

    const want = parseIdSegment(canonical[key]);
    const got = parseIdSegment(params[key]);
    return got.id === want.id && (got.named || !want.named);
  });
}

// links use bare ids, so each click loads the same music again after redirecting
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
  const { id } = parseIdSegment(params.release ?? params.artist);
  if (id === undefined) throw notFound();

  const music = await getMusic(id);
  if (!music) throw notFound();

  const canonical = canonicalParams(music);

  if (!isCanonical(params, canonical)) {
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

  const path = encodeURI(`/${canonical.artist}${canonical.release ? `/${canonical.release}` : ""}`);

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
