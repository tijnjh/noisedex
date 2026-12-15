import { IconStack } from "#components/icon-stack";
import { PlayIcon } from "#components/icons/PlayIcon";
import { StopIcon } from "#components/icons/StopIcon";
import { WaveformIcon } from "#components/icons/WaveformIcon";
import { usePopover } from "#components/popover";
import { Spinner } from "#components/spinner";
import {
  audioStatusAtom,
  nowPlayingAtom,
  playOnHoverAtom,
  previewPlayback,
  type PlaybackTrack,
} from "#lib/playback";
import { cn } from "cn";
import { hapticTrigger } from "ios-haptics";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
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
  const status = useAtomValue(audioStatusAtom);

  return (
    <button
      type="button"
      aria-label={isThisTrackPlaying ? "Stop playback" : "Play track"}
      aria-pressed={isThisTrackPlaying}
      {...props}
      ref={hapticTrigger}
      data-cuelume-toggle
      className={cn(className, "shrink-0 justify-center", !label && "size-9")}
      style={color ? { backgroundColor: color, color: textOn(color) } : undefined}
      disabled={!track.url}
      onClick={() => setNowPlaying(isThisTrackPlaying ? undefined : track)}
    >
      <IconStack
        icons={[
          <PlayIcon key="play" fill="currentColor" className="size-5" />,
          <Spinner key="loading" className="size-5" />,
          <StopIcon key="stop" fill="currentColor" className="size-5" />,
        ]}
        active={isThisTrackPlaying ? (status === "loading" ? 1 : 2) : 0}
      />
      {label && (
        <TextMorph duration={250} ease="cubic-bezier(0.23, 1, 0.32, 1)">
          {isThisTrackPlaying ? "stop" : label}
        </TextMorph>
      )}
    </button>
  );
}

// white text on a dark background, black on a light one (oklch lightness 0.6 is about where the
// contrast of the two is equal). browsers without relative colors keep the inherited text color
const textOn = (background: string) =>
  `oklch(from ${background} clamp(0, (0.6 - l) * 1000, 1) 0 0)`;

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

// plays on hover (if enabled) or a hold (touch, or mouse with hover off); a `popover` function only shows while playing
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
    // always wrapped, so starting playback grows the icon in instead of swapping the tree
    // undefined (not false) when there's no card, or the popover opens empty
    card == null ? undefined : (
      <PlayingPrefix active={Boolean(playing || loading)} loading={loading}>
        {card}
      </PlayingPrefix>
    ),
  );

  // the hover in progress, so a track that loads after the pointer left never starts
  const hover = useRef<{ url?: string }>(undefined);

  // tracked so releasing a hold doesn't click through, and where it started so a scroll cancels it
  const hold = useRef<{
    timer?: ReturnType<typeof setTimeout>;
    held?: boolean;
    mouse: boolean;
    x: number;
    y: number;
  }>(undefined);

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
      // a mouse is still hovering, so its popover stays until it leaves
      if (!hold.current.mouse) hide();
      stop();
    } else hold.current = undefined;
  };

  const props: HTMLAttributes<HTMLElement> = {
    ...popoverProps,
    onPointerEnter(event) {
      if (event.pointerType === "mouse" && playOnHover) start();
    },

    onPointerLeave(event) {
      if (event.pointerType !== "mouse") return;

      // the button may come up outside, so drop the hold here or it swallows the next click
      clearTimeout(hold.current?.timer);
      hold.current = undefined;
      stop();
    },

    // holding plays on touch, and on desktop when hover playback is off (otherwise hover already plays)
    onPointerDown(event) {
      const mouse = event.pointerType === "mouse";

      if (mouse && (playOnHover || event.button !== 0)) return;

      const current: NonNullable<typeof hold.current> = (hold.current = {
        mouse,
        x: event.clientX,
        y: event.clientY,
      });
      const target = event.currentTarget;

      current.timer = setTimeout(() => {
        current.held = true;
        show({ currentTarget: target }, !mouse);
        start();
      }, 300);
    },

    // a finger that moves before the hold kicks in is scrolling, not holding
    onPointerMove(event) {
      const current = hold.current;

      if (!current || current.mouse || current.held) return;

      if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > 8) {
        clearTimeout(current.timer);
        hold.current = undefined;
      }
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

const prefixHidden = { width: 0, marginRight: -8, opacity: 0, filter: "blur(2px)" };
const prefixShown = { width: "auto", marginRight: 0, opacity: 1, filter: "blur(0px)" };

function PlayingPrefix({
  active,
  loading,
  children,
}: {
  active: boolean;
  loading: boolean;
  children: ReactNode;
}) {
  const status = useAtomValue(audioStatusAtom);
  const buffering = !loading && status === "loading";

  return (
    <Skeleton loading={loading} label="Loading track">
      <div className="flex items-start gap-2">
        <AnimatePresence initial={false}>
          {active && (
            <m.span
              key="status"
              // the negative margin cancels the gap while the slot is closed
              initial={prefixHidden}
              animate={prefixShown}
              exit={prefixHidden}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="flex h-lh shrink-0 items-center overflow-hidden"
              aria-label={buffering ? "loading" : "playing"}
            >
              <IconStack
                icons={[
                  <WaveformIcon key="playing" className="size-5" />,
                  <Spinner key="loading" className="size-5" />,
                ]}
                active={buffering ? 1 : 0}
              />
            </m.span>
          )}
        </AnimatePresence>
        {children}
      </div>
    </Skeleton>
  );
}
