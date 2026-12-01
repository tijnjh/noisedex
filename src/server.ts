import { upstreamFailureHeader } from "#lib/constants";
import { throttleCrawler } from "#lib/crawlers.server";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

export default createServerEntry({
  async fetch(request, options) {
    const url = new URL(request.url);
    // an empty CANONICAL_HOST turns the redirect off, so previews stay on their own url
    const host = process.env.CANONICAL_HOST ?? "noisedex.com";

    if (!import.meta.env.DEV && host && url.host !== host) {
      return new Response(null, {
        status: 307,
        headers: {
          Location: `https://${host}${url.pathname}${url.search}`,
          "Cache-Control": "no-store",
        },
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
