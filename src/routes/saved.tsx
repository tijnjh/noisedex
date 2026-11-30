import { BookmarkIcon } from "#components/bookmark-icon";
import { Chip } from "#components/chip";
import { Layout } from "#components/layout";
import { encodeItunesId } from "#lib/api/platforms/itunes-data";
import { siteName } from "#lib/constants";
import { useSavedEntries, type SavedEntry } from "#lib/saved";
import { scrollRegions } from "#lib/scroll-regions";
import { createFileRoute, Link } from "@tanstack/react-router";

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

  return (
    <Layout>
      <div
        data-scroll-restoration-id={scrollRegions.content}
        className="flex h-full flex-col gap-3 overflow-y-auto p-3"
      >
        <h1 className="section-divider">saved for later</h1>

        {entries.length ? (
          <div className="cool-grid">
            {entries.map((entry) => (
              <SavedChip key={entry.id} entry={entry} onRemove={() => remove(entry.id)} />
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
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
      <p className="flex items-center gap-2">
        nothing saved yet. use <BookmarkIcon /> save for later on an artist, album or track.
      </p>

      <Link to="/" className="btn">
        browse genres
      </Link>
    </div>
  );
}
