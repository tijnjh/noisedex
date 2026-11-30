import { upstreamFailureHeader } from "#lib/constants";
import { throttleCrawler } from "#lib/crawler-throttle.server";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

export default createServerEntry({
  async fetch(request, options) {
    const url = new URL(request.url);
    const host = process.env.CANONICAL_HOST || "noisedex.com";

    if (!import.meta.env.DEV && url.host !== host) {
      return new Response(null, {
        status: 307,
        headers: {
          Location: `https://${host}${url.pathname}${url.search}`,
          "Cache-Control": "no-store",
        },
      });
    }

    // robots.txt and sitemaps are cheap, and crawlers need them to learn the crawl delay
    if (!/^\/(robots\.txt|sitemap)/.test(url.pathname)) {
      const throttled = throttleCrawler(request);
      if (throttled) return throttled;
    }

    const response = await handler.fetch(request, options);
    if (!response.headers.has(upstreamFailureHeader)) return response;

    const headers = new Headers(response.headers);
    headers.delete(upstreamFailureHeader);
    headers.set("Retry-After", "300");
    headers.set("Cache-Control", "no-store");

    return new Response(response.body, { status: 503, headers });
  },
});
