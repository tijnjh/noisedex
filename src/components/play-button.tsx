import { usePopover } from "#components/popover";
import {
  nowPlayingAtom,
  playOnHoverAtom,
  previewPlayback,
  type PlaybackTrack,
} from "#lib/playback";
import { cn } from "cn";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useRef, useState, type ComponentProps, type HTMLAttributes, type ReactNode } from "react";
import { Skeleton } from "skullet/react";
import { TextMorph } from "torph/react";

export function PlayButton({
  track,
  color,
  label,
  className = "btn",
  ...props
}: ComponentProps<"button"> & { track: PlaybackTrack; color?: string; label?: string }) {
  const [nowPlaying, setNowPlaying] = useAtom(nowPlayingAtom);
  const isThisTrackPlaying = Boolean(track.url) && nowPlaying?.url === track.url;

  return (
    <button
      type="button"
      aria-label={isThisTrackPlaying ? "Stop playback" : "Play track"}
      aria-pressed={isThisTrackPlaying}
      {...props}
      className={cn(className, "shrink-0 justify-center", !label && "size-9")}
      style={{ backgroundColor: color }}
      disabled={!track.url}
      onClick={() => setNowPlaying(isThisTrackPlaying ? undefined : track)}
    >
      {isThisTrackPlaying ? "■" : "▶"}
      {label && (
        <TextMorph duration={250} ease="cubic-bezier(0.23, 1, 0.32, 1)">
          {isThisTrackPlaying ? "stop" : label}
        </TextMorph>
      )}
    </button>
  );
}

export function TrackCard({ track, note }: { track: PlaybackTrack; note?: string }) {
  return (
    <div className="flex flex-col">
      {note && <span className="text-sm opacity-60">{note}</span>}
      <span className="font-bold">{track.title}</span>
      {track.artist && <span>{track.artist}</span>}
    </div>
  );
}

const sampleTrack: PlaybackTrack = { title: "A track title", artist: "An artist" };

export interface HoverPlayAction {
  props: HTMLAttributes<HTMLElement>;
  popover: ReactNode;
}

// plays on hover (if enabled) or touch hold; a `popover` function only shows while playing
export function useHoverPlayAction(
  load: () => PlaybackTrack | undefined | Promise<PlaybackTrack | undefined>,
  popover?: ReactNode | ((playing: PlaybackTrack) => ReactNode),
): HoverPlayAction {
  const playOnHover = useAtomValue(playOnHoverAtom);
  const setNowPlaying = useSetAtom(nowPlayingAtom);
  const [playing, setPlaying] = useState<PlaybackTrack>();
  const [loading, setLoading] = useState(false);

  const card =
    typeof popover === "function"
      ? playing || loading
        ? popover(playing ?? sampleTrack)
        : undefined
      : popover;

  const {
    props: popoverProps,
    show,
    hide,
    popover: element,
  } = usePopover(
    (playing || loading) && card != null ? (
      <PlayingPrefix loading={loading}>{card}</PlayingPrefix>
    ) : (
      card
    ),
  );

  // the hover in progress, so a track that loads after the pointer left never starts
  const hover = useRef<{ url?: string }>(undefined);

  // tracked so releasing a hold doesn't click through
  const hold = useRef<{ timer?: ReturnType<typeof setTimeout>; held?: boolean }>(undefined);

  const start = () => {
    const current: { url?: string } = (hover.current = {});
    const track = load();

    if (track instanceof Promise) setLoading(true);

    void Promise.resolve(track).then((track) => {
      if (hover.current !== current) return;

      setLoading(false);

      if (!track?.url) return;

      current.url = track.url;
      setNowPlaying(track);
      setPlaying(track);
    });
  };

  const stop = () => {
    const url = hover.current?.url;

    hover.current = undefined;
    setPlaying(undefined);
    setLoading(false);

    if (url) setNowPlaying((playing) => (playing?.url === url ? undefined : playing));
  };

  const release = () => {
    clearTimeout(hold.current?.timer);

    if (hold.current?.held) {
      hide();
      stop();
    } else hold.current = undefined;
  };

  const props: HTMLAttributes<HTMLElement> = {
    ...popoverProps,
    onPointerEnter(event) {
      if (event.pointerType === "mouse" && playOnHover) start();
    },

    onPointerLeave(event) {
      if (event.pointerType === "mouse") stop();
    },

    onPointerDown(event) {
      if (event.pointerType === "mouse") return;

      const current: typeof hold.current = (hold.current = {});
      const target = event.currentTarget;

      current.timer = setTimeout(() => {
        current.held = true;
        show({ currentTarget: target }, true);
        start();
      }, 300);
    },

    onPointerUp: release,
    onPointerCancel: release,

    onContextMenu(event) {
      if (hold.current?.held) event.preventDefault();
    },

    onClickCapture(event) {
      if (!hold.current?.held) return;

      event.preventDefault();
      event.stopPropagation();
      hold.current = undefined;
    },
  };

  return { props, popover: element };
}

// plays the example track of a genre or artist, and always shows its card
export function useExampleTrackHover(preview: { title: string | null; url: string | null }) {
  const track = previewPlayback(preview);

  return useHoverPlayAction(() => track, <TrackCard track={track} />);
}

function PlayingPrefix({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <Skeleton loading={loading} label="Loading track">
      <div className="flex items-start gap-2">
        <span className="flex h-lh shrink-0 items-center" aria-label="playing">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4"
            aria-hidden="true"
          >
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
        </span>
        {children}
      </div>
    </Skeleton>
  );
}
