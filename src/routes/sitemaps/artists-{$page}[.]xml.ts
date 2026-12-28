import { getSitemapArtists, getSitemapNames } from "#lib/api/platforms/artist-index.server";
import { artistParams, musicPath } from "#lib/music-links";
import { urlsetResponse } from "#lib/sitemap.server";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sitemaps/artists-{$page}.xml")({
  server: {
    handlers: {
      // "top" has the best known artists, and the numbered ones have the rest
      GET: async ({ params }) => {
        const names = await getSitemapNames();
        if (!names.includes(params.page)) return new Response("Not found", { status: 404 });

        const artists = await getSitemapArtists(params.page);

        return urlsetResponse(
          artists.map(([artistId, artistName]) =>
            musicPath(artistParams({ artistId, artistName })),
          ),
        );
      },
    },
  },
});
