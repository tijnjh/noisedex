import { siteUrl } from "./constants";

const crawlDelaySeconds = 20;

// without facebookexternalhit, which makes the link previews
const slowCrawlers = [
  "ClaudeBot",
  "anthropic-ai",
  "SemrushBot",
  "AhrefsBot",
  "meta-externalagent",
  "meta-webindexer",
  "GPTBot",
  "MJ12bot",
];

const slowCrawler = new RegExp(slowCrawlers.join("|"), "i");

// robots.txt and sitemaps are cheap, and crawlers need them to learn the crawl delay
const unthrottledPath = /^\/(robots\.txt|sitemap)/;

// search pages are noindex and lucky searches only redirect, so crawling them wastes crawl budget
const rules = `Allow: /\nDisallow: /search`;

// a crawler with its own group ignores the * group, so each one repeats the rules
export const robotsTxt = `${[
  `User-agent: *\n${rules}`,
  ...slowCrawlers.map(
    (crawler) => `User-agent: ${crawler}\n${rules}\nCrawl-delay: ${crawlDelaySeconds}`,
  ),
  `Sitemap: ${siteUrl}/sitemap.xml`,
].join("\n\n")}\n`;

// a few requests a day in total, so they can ask itunes more often than the other crawlers
const searchEngine = /Googlebot|Google-InspectionTool|bingbot|DuckDuckBot/i;

export const isSearchEngine = (userAgent = "") => searchEngine.test(userAgent);

const lastRender = new Map<string, number>();

// returns a 429 when a slow crawler comes back before its crawl delay ends
export function throttleCrawler(request: Request) {
  if (unthrottledPath.test(new URL(request.url).pathname)) return;

  const crawler = request.headers.get("user-agent")?.match(slowCrawler)?.[0]?.toLowerCase();
  if (!crawler) return;

  const now = Date.now();
  const wait = (lastRender.get(crawler) ?? 0) + crawlDelaySeconds * 1000 - now;

  if (wait > 0) {
    return new Response("Too Many Requests", {
      status: 429,
      headers: { "Retry-After": String(Math.ceil(wait / 1000)), "Cache-Control": "no-store" },
    });
  }

  lastRender.set(crawler, now);
}
