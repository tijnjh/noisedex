import { cached } from "../../cache.server";
import * as catalog from "./itunes-catalog";

// itunes 403s our prod ip, so when ITUNES_PROXY (a base url like https://some-itunes-proxy.fly.dev)
// is set, itunes.apple.com calls go there instead; unset, everything stays direct
const itunesOrigin = "https://itunes.apple.com";
const proxy = process.env.ITUNES_PROXY?.replace(/\/+$/, "");
if (proxy) {
  const direct = globalThis.fetch;
  globalThis.fetch = ((input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (!url.startsWith(`${itunesOrigin}/`)) return direct(input, init);
    return direct(proxy + url.slice(itunesOrigin.length), init);
  }) as typeof fetch;
}

const attempts = 2;

// the client only throws the status text, and a block or rate limit won't clear in 300ms
const blocked = /^(Forbidden|Too Many Requests)$/;

// retries once, since itunes fails now and then, and logs why
function resilient<Args extends unknown[], T>(name: string, load: (...args: Args) => Promise<T>) {
  return async (...args: Args) => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await load(...args);
      } catch (error) {
        console.error(`itunes ${name} failed (attempt ${attempt}/${attempts})`, args, error);
        if (attempt >= attempts || blocked.test((error as Error).message)) throw error;
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }
  };
}

export const getMusic = cached(resilient("getMusic", catalog.getMusic));
export const getArtistName = cached(resilient("getArtistName", catalog.getArtistName));
export const getArtistNames = cached(resilient("getArtistNames", catalog.getArtistNames));
export const searchArtists = cached(resilient("searchArtists", catalog.searchArtists));
export const searchMusic = cached(resilient("searchMusic", catalog.searchMusic));
