import { audioStatusAtom, nowPlayingAtom } from "#lib/playback";
import { useLocation } from "@tanstack/react-router";
import { useAtom, useSetAtom } from "jotai";
import { useEffect, useRef } from "react";

// an empty wav, played once on the first gesture to unlock the element
const silence =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

const gestures = ["pointerdown", "pointerup", "keydown"] as const;

export function NowPlayingAudio() {
  const [nowPlaying, setNowPlaying] = useAtom(nowPlayingAtom);
  const setStatus = useSetAtom(audioStatusAtom);
  const pathname = useLocation({ select: (location) => location.pathname });
  const audio = useRef<HTMLAudioElement>(null);
  const url = nowPlaying?.url;

  // stop whatever was playing once the page changes
  useEffect(() => setNowPlaying(undefined), [pathname, setNowPlaying]);

  // browsers only start audio from a tap or click, and a hold or hover starts after one, so the
  // same element is reused for every preview and unlocked by playing silence on the first gesture
  useEffect(() => {
    const element = audio.current;

    if (!element) return;

    const unlock = () => {
      if (hasTrack(element)) return;

      for (const type of gestures) document.removeEventListener(type, unlock, true);

      element.src = silence;
      element
        .play()
        .then(() => {
          if (element.src === silence) element.pause();
        })
        .catch(() => {});
    };

    for (const type of gestures) document.addEventListener(type, unlock, true);

    return () => {
      for (const type of gestures) document.removeEventListener(type, unlock, true);
    };
  }, []);

  useEffect(() => {
    const element = audio.current;

    if (!element) return;

    if (!url) {
      element.pause();
      element.removeAttribute("src");
      return;
    }

    setStatus("loading");
    element.src = url;
    // rejects when interrupted by the next track, or blocked before any gesture
    element.play().catch(() => {});
  }, [url, setStatus]);

  return (
    <audio
      ref={audio}
      preload="none"
      onWaiting={() => setStatus("loading")}
      onPlaying={() => setStatus("playing")}
      onEnded={() => setNowPlaying(undefined)}
      onError={() => {
        if (hasTrack(audio.current)) setNowPlaying(undefined);
      }}
    />
  );
}

// a preview is loaded, not nothing or the unlocking silence
function hasTrack(element: HTMLAudioElement | null) {
  const src = element?.getAttribute("src");

  return Boolean(src) && src !== silence;
}
