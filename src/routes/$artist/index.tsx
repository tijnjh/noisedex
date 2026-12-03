import * as $itunes from "#lib/api/platforms/itunes";
import { releaseFilters } from "#lib/release-type";
import { MusicPage, loadMusic, musicHead, pendingMusicPage } from "./-release";
import { createFileRoute } from "@tanstack/react-router";
import * as v from "valibot";

export const Route = createFileRoute("/$artist/")({
  ssr: () => $itunes.ssrForCrawlers(),
  pendingComponent: pendingMusicPage,
  validateSearch: v.object({
    filter: v.optional(v.fallback(v.picklist(releaseFilters), "All")),
  }),
  loader: ({ params }) => loadMusic(params),
  head: ({ loaderData }) => musicHead(loaderData),
  component: RouteComponent,
});

function RouteComponent() {
  return <MusicPage music={Route.useLoaderData()} />;
}
