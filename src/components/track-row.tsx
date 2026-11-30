import { PlayButton, TrackCard, useHoverPlayAction } from "#components/play-button";
import { encodeItunesId } from "#lib/api/platforms/itunes-data";
import { itunesPlayback } from "#lib/playback";
import { formatMillis } from "#lib/utils";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import type { ResultMusicTrack } from "itunes-store-api";

export function ExplicitBadge() {
  return (
    <abbr
      title="explicit"
      className="inline-grid h-4 min-w-4 shrink-0 place-items-center bg-current/15 px-1 text-[10px] font-bold no-underline"
    >
      E
    </abbr>
  );
}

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
      <PlayButton track={playback} className="-mr-px btn" />

      <Link
        {...hover.props}
        to="/$itunesId"
        params={{ itunesId: encodeItunesId(track.trackId) }}
        draggable={false}
        aria-current={current ? "page" : undefined}
        className={cn(current ? "btn-inverse" : "btn", "min-w-0 grow gap-3 px-0")}
      >
        <span className="w-8 shrink-0 text-right text-sm tabular-nums opacity-50">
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

      {hover.popover}
    </div>
  );
}
