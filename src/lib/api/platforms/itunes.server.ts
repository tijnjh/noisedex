import { cached } from "../../cache.server";
import * as catalog from "./itunes-catalog";

// itunes 403s our prod ip, so when ITUNES_PROXY (a base url like https://some-itunes-proxy.fly.dev)
// is set, itunes.apple.com calls go there instead; unset, everything stays direct
const itunesOrigin = "https://itunes.apple.com";
const proxy = process.env.ITUNES_PROXY?.replace(/\/+$/, "");

type ItunesError = Error & { status?: number };

// the client throws only the status text, which is empty over http/2, so failures are thrown
// here with the status, the retry-after and the start of the body
const direct = globalThis.fetch;
globalThis.fetch = (async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!url.startsWith(`${itunesOrigin}/`)) return direct(input, init);

  const response = await direct(proxy ? proxy + url.slice(itunesOrigin.length) : input, init);
  if (response.ok) return response;

  const body = (await response.text()).replace(/\s+/g, " ").slice(0, 200);
  const retryAfter = response.headers.get("retry-after");

  throw Object.assign(
    new Error(
      `${response.status} ${response.statusText} from ${proxy ? "proxy" : "itunes"}` +
        `${retryAfter ? `, retry-after ${retryAfter}` : ""}: ${body}`,
    ),
    { status: response.status },
  ) satisfies ItunesError;
}) as typeof fetch;

const attempts = 2;

// a block or rate limit wont clear in 300ms
const blocked = new Set([403, 429]);

// retries once, since itunes fails now and then, and logs why
function resilient<Args extends unknown[], T>(name: string, load: (...args: Args) => Promise<T>) {
  return async (...args: Args) => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await load(...args);
      } catch (error) {
        const { message, status } = error as ItunesError;

        console.error(
          `itunes ${name} failed (attempt ${attempt}/${attempts}) ${JSON.stringify(args)}: ${message}`,
        );

        if (attempt >= attempts || blocked.has(status!)) throw error;

        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }
  };
}

export const getMusic = cached(resilient("getMusic", catalog.getMusic));
export const getArtistNames = cached(resilient("getArtistNames", catalog.getArtistNames));
export const searchArtists = cached(resilient("searchArtists", catalog.searchArtists));
export const searchMusic = cached(resilient("searchMusic", catalog.searchMusic));
