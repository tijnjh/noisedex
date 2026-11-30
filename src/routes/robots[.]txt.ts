import { crawlDelaySeconds, siteUrl } from "#lib/constants";
import { createFileRoute } from "@tanstack/react-router";

const slowCrawlers = ["ClaudeBot", "anthropic-ai", "SemrushBot", "AhrefsBot"];

// a crawler with its own group ignores the * group, so each one repeats the rules
const robots = [
  `User-agent: *\nAllow: /`,
  ...slowCrawlers.map(
    (crawler) => `User-agent: ${crawler}\nAllow: /\nCrawl-delay: ${crawlDelaySeconds}`,
  ),
  `Sitemap: ${siteUrl}/sitemap.xml`,
].join("\n\n");

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(`${robots}\n`, {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        }),
    },
  },
});
