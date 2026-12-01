import { robotsTxt } from "#lib/crawlers.server";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(robotsTxt, {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        }),
    },
  },
});
