import * as $itunes from "#lib/api/platforms/itunes";
import { MusicPage, loadMusic, musicHead, pendingMusicPage } from "./-release";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/$artist/$release")({
  ssr: () => $itunes.ssrForCrawlers(),
  pendingComponent: pendingMusicPage,
  loader: ({ params }) => loadMusic(params),
  head: ({ loaderData }) => musicHead(loaderData),
  component: RouteComponent,
});

function RouteComponent() {
  return <MusicPage music={Route.useLoaderData()} />;
}
