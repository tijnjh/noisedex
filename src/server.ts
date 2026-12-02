import { upstreamFailureHeader } from "#lib/constants";
import { throttleCrawler } from "#lib/crawlers.server";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

// until 11 nov 2026 music pages lived at /artist/<id>, /album/<id> and /track/<id>
const legacyMusicPath = /^\/(?:artist|album|track)\/([\w-]{1,8})\/?$/;

export default createServerEntry({
  async fetch(request, options) {
    const url = new URL(request.url);

    // permanent, so search engines move the old urls' ranking to the new ones
    const legacy = url.pathname.match(legacyMusicPath);
    if (legacy) {
      return new Response(null, {
        status: 301,
        headers: { Location: `/${legacy[1]}${url.search}` },
      });
    }

    const throttled = throttleCrawler(request);
    if (throttled) return throttled;

    const response = await handler.fetch(request, options);
    if (!response.headers.has(upstreamFailureHeader)) return response;

    const headers = new Headers(response.headers);
    headers.delete(upstreamFailureHeader);
    headers.set("Retry-After", "300");
    headers.set("Cache-Control", "no-store");

    return new Response(response.body, { status: 503, headers });
  },
});
