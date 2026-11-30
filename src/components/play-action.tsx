import { PlayButton, TrackCard } from "#components/play-button";
import { usePopover } from "#components/popover";
import { useResolved } from "#hooks/use-resolved";
import type { PlaybackTrack } from "#lib/playback";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Skeleton } from "skullet/react";

export interface PagePlayback {
  track: PlaybackTrack;
  note?: string;
}

export function PlayAction({
  playback,
  accentColor,
}: {
  playback?: PagePlayback | Promise<PagePlayback | undefined>;
  accentColor?: string | Promise<string | undefined>;
}) {
  const resolved = useResolved(playback);
  const color = useResolved(accentColor).value;

  const track = resolved.value?.track ?? {};
  const { props, popover } = usePopover(<TrackCard track={track} note={resolved.value?.note} />);

  return (
    <AnimatePresence initial={false}>
      {(resolved.pending || resolved.value) && (
        <m.div
          className="shrink-0 overflow-hidden"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: "auto", opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
        >
          <Skeleton loading={resolved.pending} label="Loading playback">
            <PlayButton {...props} track={track} color={color} label="play" />
          </Skeleton>

          {popover}
        </m.div>
      )}
    </AnimatePresence>
  );
}
