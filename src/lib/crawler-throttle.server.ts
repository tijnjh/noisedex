import { crawlDelaySeconds } from "./constants";

const heavyCrawlers = /ClaudeBot|anthropic-ai|SemrushBot|AhrefsBot/i;

const lastRender = new Map<string, number>();

export function throttleCrawler(request: Request) {
  const crawler = request.headers.get("user-agent")?.match(heavyCrawlers)?.[0]?.toLowerCase();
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
