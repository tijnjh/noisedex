import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";

export interface PlaybackTrack {
  title?: string;
  artist?: string;
  artworkSrc?: string;
  url?: string;
}

// undefined while nothing plays
export const nowPlayingAtom = atom<PlaybackTrack>();

export const playOnHoverAtom = atomWithStorage("play-on-hover", false);

export function itunesPlayback(track: {
  trackName: string;
  artistName: string;
  artworkUrl100: string;
  previewUrl: string;
}): PlaybackTrack {
  return {
    title: track.trackName,
    artist: track.artistName,
    artworkSrc: track.artworkUrl100,
    url: track.previewUrl,
  };
}

// the example track everynoise attaches to genres and artists, titled like `e.g. Artist "Title"`
export function previewPlayback(preview: {
  title: string | null;
  url: string | null;
}): PlaybackTrack {
  const url = preview.url ?? undefined;

  const match = (preview.title ?? "")
    .replace(/^e\.g\./, "")
    .trim()
    .match(/^(.+?)\s+"([\s\S]*)"$/);

  return match
    ? { artist: match[1], title: match[2], url }
    : { title: preview.title ?? undefined, url };
}
