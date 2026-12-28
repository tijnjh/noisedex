import { XIcon } from "#components/icons/XIcon";
import { GenreChip } from "#components/genre-chip";
import { Layout } from "#components/layout";
import { LoadingPage } from "#components/status-page";
import { VirtualGrid } from "#components/virtual-grid";
import { useGenreFilters } from "#hooks/use-genre-filters";
import * as $everynoise from "#lib/api/platforms/everynoise";
import * as $itunes from "#lib/api/platforms/itunes";
import { siteUrl } from "#lib/constants";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";

const crawlerGenreCount = 500;

export const Route = createFileRoute("/")({
  // the full genre list is 2.4mb, so we load it on the browser hehe. crawlers get links to the most
  // popular genres in the html, and those link to the others
  ssr: () => $itunes.ssrForCrawlers(),
  loader: async () => {
    const genres = await $everynoise.getAllGenres();
    const forCrawler = $itunes.ssrForCrawlers();

    return { genres: forCrawler ? genres.slice(0, crawlerGenreCount) : genres, forCrawler };
  },
  head: () => ({ links: [{ rel: "canonical", href: siteUrl }] }),
  component: RouteComponent,
  pendingComponent: () => <LoadingPage label="Loading genres" />,
});

function RouteComponent() {
  const { genres, forCrawler } = Route.useLoaderData();
  const { query, sort, setQuery } = useGenreFilters();

  const sortedGenres = useMemo(() => {
    const term = query.toLowerCase();
    const filtered = term
      ? genres.filter((genre) => genre.genreName.toLowerCase().includes(term))
      : genres;
    return sort.apply(filtered);
  }, [genres, query, sort]);

  return (
    <Layout>
      {sortedGenres.length ? (
        <VirtualGrid
          entries={sortedGenres}
          getKey={(genre) => genre.genreName}
          renderAll={forCrawler}
        >
          {(genre) => <GenreChip genre={genre} />}
        </VirtualGrid>
      ) : (
        <div className="flex flex-col items-start gap-3 p-3">
          <p role="status">
            no genres found.
            {query.trim() && " press enter to search artists, albums and tracks."}
          </p>
          {query && (
            <button data-cuelume-close type="button" className="btn" onClick={() => setQuery("")}>
              <XIcon className="size-5 shrink-0" aria-hidden="true" />
              clear filter
            </button>
          )}
        </div>
      )}
    </Layout>
  );
}
