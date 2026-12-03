import { LoadingPage } from "#components/status-page";
import * as $itunes from "#lib/api/platforms/itunes";
import { encodeItunesId, parseItunesId } from "#lib/api/platforms/itunes-data";
import type { PageAccent } from "#lib/page-accent";
import { isSingleRelease, releaseFilters } from "#lib/release-type";
import { AlbumPage, albumHead, loadAlbum } from "./-album";
import { ArtistPage, artistHead, loadArtist } from "./-artist";
import { TrackPage, trackHead, loadTrack } from "./-track";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import * as v from "valibot";

// artists, albums and tracks share one id space, so they share this route
export const Route = createFileRoute("/$itunesId/")({
  ssr: () => $itunes.ssrForCrawlers(),
  pendingComponent: () => <LoadingPage label="Loading music" />,
  validateSearch: v.object({
    // filters the discography on artist pages
    filter: v.optional(v.fallback(v.picklist(releaseFilters), "All")),
  }),

  loader: async ({ params }) => {
    const id = parseItunesId(params.itunesId);
    if (id === undefined) throw notFound();

    const music = await $itunes.getMusic(id);
    if (!music) throw notFound();

    switch (music.type) {
      case "artist":
        return page("artist", loadArtist(music));

      case "album":
        // a single is just its one track, so show that instead
        if (isSingleRelease(music.album.collectionName, music.tracks.length)) {
          throw redirect({
            to: "/$itunesId",
            params: { itunesId: encodeItunesId(music.tracks[0].trackId) },
            replace: true,
            // permanent, so search engines index the track instead of the single
            statusCode: 301,
          });
        }

        return page("album", loadAlbum(music));

      case "track":
        return page("track", loadTrack(music));
    }
  },

  head: ({ loaderData }) => {
    switch (loaderData?.type) {
      case "artist":
        return artistHead(loaderData.data);
      case "album":
        return albumHead(loaderData.data);
      case "track":
        return trackHead(loaderData.data);
      default:
        return {};
    }
  },

  component: MusicPage,
});

// lifts the accent to the top, where usePageAccent looks for it
function page<Type extends string, Data extends { accent: PageAccent }>(type: Type, data: Data) {
  return { type, accent: data.accent, data };
}

function MusicPage() {
  const music = Route.useLoaderData();

  switch (music.type) {
    case "artist":
      return <ArtistPage {...music.data} />;
    case "album":
      return <AlbumPage {...music.data} />;
    case "track":
      return <TrackPage {...music.data} />;
  }
}
