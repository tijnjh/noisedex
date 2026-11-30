# noisedex

music explorer client thingy

a genre-centric music discovery platform, that unifies data from multiple sources

initially started as a better version of everynoise.com, but added some more stuff on top

NOT VIBECODED -- 100% human slop

[noisedex.com](https://noisedex.com)

## data sources

- [every noise at once](https://everynoise.com), via [everynoise-json](https://github.com/tijnjh/everynoise-json) on jsdelivr - genres, related genres, artist mappings and previews
- [itunes](https://www.apple.com/itunes/) — search, artist discographies, albums, tracks, artwork and audio previews
- [spotify](https://open.spotify.com) - artist lookup and metadata
- [wikipedia](https://en.wikipedia.org) - artist and album descriptions, genre context
- [the needle drop](https://theneedledrop.com) - review links from a locally stored index

last.fm, bandcamp, AOTY and RYM are linked, not data sources

## stack

react, tanstack start, jotai, tailwindcss and vite+

## development

```sh
pnpm install
pnpm dev
```

`pnpm check` checks formatting, lint and types `pnpm build` builds for production;
`node .output/server/index.mjs` starts the server.

## itunes proxy

if itunes starts answering your server with `Forbidden` (it blocks some datacenter ips), deploy this script somewhere it isn't blocked and point `ITUNES_PROXY` at it, e.g. `ITUNES_PROXY=https://your-proxy-domain.com`. unset, itunes is called directly

```js
// server.mjs - forwards /lookup and /search to itunes.apple.com
import { createServer } from "node:http";

const port = Number(process.env.PORT) || 8080;
const allowed = new Set(["/lookup", "/search"]);

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (req.method !== "GET" || !allowed.has(url.pathname)) return res.writeHead(404).end();

  try {
    const upstream = await fetch(`https://itunes.apple.com${url.pathname}${url.search}`, {
      signal: AbortSignal.timeout(10_000),
    });
    res.writeHead(upstream.status, upstream.statusText, {
      "content-type": upstream.headers.get("content-type") ?? "application/json",
    });
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    console.error(url.pathname + url.search, error);
    res.writeHead(502, "Bad Gateway").end();
  }
}).listen(port, () => console.log(`itunes proxy on :${port}`));
```
