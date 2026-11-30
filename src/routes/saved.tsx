import { BookmarkIcon } from "#components/bookmark-icon";
import { Chip } from "#components/chip";
import { Layout } from "#components/layout";
import { encodeItunesId } from "#lib/api/platforms/itunes-data";
import { siteName } from "#lib/constants";
import { useSavedEntries, type SavedEntry } from "#lib/saved";
import { scrollRegions } from "#lib/scroll-regions";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AnimatePresence, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useState } from "react";

export const Route = createFileRoute("/saved")({
  ssr: false,
  head: () => ({
    meta: [
      { title: `Saved for later • ${siteName}` },
      { name: "robots", content: "noindex,follow" },
    ],
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { entries, remove } = useSavedEntries();
  const reduceMotion = useReducedMotion();

  // the empty state waits until the last chip has finished leaving
  const [removing, setRemoving] = useState(false);

  return (
    <Layout>
      <div
        data-scroll-restoration-id={scrollRegions.content}
        className="flex h-full flex-col gap-3 overflow-y-auto p-3"
      >
        <h1 className="section-divider">saved for later</h1>

        {(entries.length > 0 || removing) && (
          <div className="cool-grid">
            <AnimatePresence initial={false} onExitComplete={() => setRemoving(false)}>
              {entries.map((entry) => (
                <m.div
                  key={entry.id}
                  exit={{
                    opacity: 0,
                    scale: reduceMotion ? 1 : 0.97,
                    transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] },
                  }}
                >
                  <SavedChip
                    entry={entry}
                    onRemove={() => {
                      setRemoving(true);
                      remove(entry.id);
                    }}
                  />
                </m.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {!entries.length && !removing && <EmptyState />}
      </div>
    </Layout>
  );
}

function SavedChip({ entry, onRemove }: { entry: SavedEntry; onRemove: () => void }) {
  const subtitle = [entry.kind, entry.subtitle].filter(Boolean).join(" • ");

  return (
    <Chip
      to="/$itunesId"
      params={{ itunesId: encodeItunesId(entry.id) }}
      artwork={entry.artwork}
      subtitle={subtitle}
      trailing={
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${entry.title} from saved`}
          className="btn size-12 shrink-0 justify-center px-0"
        >
          ✕
        </button>
      }
    >
      {entry.title}
    </Chip>
  );
}

function EmptyState() {
  return (
    <div role="status" className="flex flex-col items-start gap-3 opacity-75">
      <p className="enter [--i:0]">
        nothing saved yet. use <BookmarkIcon className="inline align-text-bottom" /> save for later
        on an artist, album or track.
      </p>

      <div className="enter [--i:1]">
        <Link to="/" className="btn">
          browse genres
        </Link>
      </div>
    </div>
  );
}
