import { getSitemapNames } from "#lib/api/platforms/artist-index.server";
import { artistSitemapPath, sitemapIndexResponse } from "#lib/sitemap.server";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const names = await getSitemapNames();

        return sitemapIndexResponse(["/sitemaps/pages.xml", ...names.map(artistSitemapPath)]);
      },
    },
  },
});
