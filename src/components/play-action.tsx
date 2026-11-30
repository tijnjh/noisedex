import type { Layout } from "#components/layout";
import { NamedPlayButton } from "#components/play-button";
import { useResolved } from "#hooks/use-resolved";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import type { ComponentProps } from "react";
import { Skeleton } from "skullet/react";

// a labelled play button for a page's action row; slides in once there's something to play
export function PlayAction({
  playback,
  accentColor,
}: {
  playback: ComponentProps<typeof Layout>["playback"];
  accentColor: ComponentProps<typeof Layout>["accentColor"];
}) {
  const resolved = useResolved(playback);
  const color = useResolved(accentColor).value;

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
            <NamedPlayButton
              track={resolved.value?.track ?? {}}
              note={resolved.value?.note}
              color={color}
              label="play"
            />
          </Skeleton>
        </m.div>
      )}
    </AnimatePresence>
  );
}
