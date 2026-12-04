import { LetterESquareIcon } from "#components/icons/LetterESquareIcon";
import { PlayButton, TrackCard, useHoverPlayAction } from "#components/play-button";
import { musicLink, trackParams } from "#lib/music-links";
import { itunesPlayback } from "#lib/playback";
import { formatMillis } from "#lib/utils";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import type { ResultMusicTrack } from "itunes-store-api";

export function ExplicitBadge() {
  return (
    <abbr title="explicit" className="inline-flex shrink-0 no-underline">
      <LetterESquareIcon className="size-5" aria-label="explicit" />
    </abbr>
  );
}

// in digits: the last track on the disc, or this one if the count is off
const numberWidth = ({ trackCount, trackNumber }: ResultMusicTrack) =>
  Math.max(2, String(trackCount || "").length, String(trackNumber || "").length);

export function TrackRow({
  track,
  current = false,
}: {
  track: ResultMusicTrack;
  current?: boolean;
}) {
  const playback = itunesPlayback(track);
  const hover = useHoverPlayAction(
    () => playback,
    (playing) => <TrackCard track={playing} />,
  );

  return (
    <div className="flex h-control min-w-0">
      <Link
        {...hover.props}
        {...musicLink(trackParams(track))}
        draggable={false}
        aria-current={current ? "page" : undefined}
        className={cn(current ? "btn-inverse" : "btn", "min-w-0 grow gap-3 pr-0 pl-3")}
      >
        {/* as wide as the last number on the disc, so the titles line up and 100+ still fits */}
        <span
          className="shrink-0 text-sm tabular-nums opacity-50"
          style={{ width: `${numberWidth(track)}ch` }}
        >
          {track.trackNumber}
        </span>

        <span className="truncate">{track.trackName}</span>
        {track.trackExplicitness === "explicit" && <ExplicitBadge />}

        {Number.isFinite(track.trackTimeMillis) && (
          <span className="ml-auto shrink-0 pr-3 text-sm tabular-nums opacity-50">
            {formatMillis(track.trackTimeMillis)}
          </span>
        )}
      </Link>

      {/* overlaps the row's border so the two read as one control */}
      <PlayButton track={playback} className="-ml-px btn" />

      {hover.popover}
    </div>
  );
}
