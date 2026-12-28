import { idSegment, trimItunesCollectionPostfix } from "#lib/api/platforms/itunes-data";
import { linkOptions } from "@tanstack/react-router";

// artists live at /<artist>, their albums and tracks at /<artist>/<release>, and every
// segment is "<id>:<name>"
export type MusicParams = { artist: string; release?: string };

// compilations often have no artist id, so they go without the artist segment
type Credit = { artistId?: number; artistName: string };

type Album = Credit & { collectionId: number; collectionName: string };
type Track = Credit & { trackId: number; trackName: string };

// tracks on someone else's album (compilations, features) also carry the album's artist
type TrackOnAlbum = Track &
  Omit<Album, keyof Credit> & { collectionArtistId?: number; collectionArtistName?: string };

const underArtist = (credit: Credit, release: string): MusicParams =>
  credit.artistId
    ? { artist: idSegment(credit.artistId, credit.artistName), release }
    : { artist: release };

export const artistParams = ({ artistId, artistName }: { artistId: number; artistName: string }) =>
  ({ artist: idSegment(artistId, artistName) }) satisfies MusicParams;

export const albumParams = (album: Album) =>
  underArtist(
    album,
    idSegment(album.collectionId, trimItunesCollectionPostfix(album.collectionName)),
  );

export const trackParams = (track: Track) =>
  underArtist(track, idSegment(track.trackId, track.trackName));

export const trackAlbumParams = (track: TrackOnAlbum) =>
  albumParams({
    ...track,
    artistId: track.collectionArtistId ?? track.artistId,
    artistName: track.collectionArtistName ?? track.artistName,
  });

export function musicLink({ artist, release }: MusicParams) {
  return release
    ? linkOptions({ to: "/$artist/$release", params: { artist, release } })
    : linkOptions({ to: "/$artist", params: { artist } });
}

// home > artist > release
export const releaseBreadcrumbs = (credit: Credit, release: { name: string; path: string }) => [
  ...(credit.artistId
    ? [
        {
          name: credit.artistName,
          path: musicPath(artistParams({ ...credit, artistId: credit.artistId })),
        },
      ]
    : []),
  release,
];

export const musicPath = ({ artist, release }: MusicParams) =>
  encodeURI(`/${artist}${release ? `/${release}` : ""}`);
