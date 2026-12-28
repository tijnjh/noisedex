import { cached } from "../../cache.server";
import { waitUntil } from "cloudflare:workers";
import { readArtist, saveArtist } from "./artist-store.server";
import * as catalog from "./itunes-catalog";

// itunes 403s our prod ip, so when ITUNES_PROXY (a base url like https://some-itunes-proxy.fly.dev)
// is set, itunes.apple.com calls go there instead; unset, everything stays direct
const itunesOrigin = "https://itunes.apple.com";
const proxy = process.env.ITUNES_PROXY?.replace(/\/+$/, "");

type ItunesError = Error & { status?: number };

// the client throws only the status text, so failures are thrown here with the status, the
// headers and the start of the body, which show if the proxy or itunes refused
const direct = globalThis.fetch;
globalThis.fetch = (async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!url.startsWith(`${itunesOrigin}/`)) return direct(input, init);

  const response = await direct(proxy ? proxy + url.slice(itunesOrigin.length) : input, init);
  if (response.ok) return response;

  const body = (await response.text()).replace(/\s+/g, " ").slice(0, 200);
  const headers = [...response.headers].map(([name, value]) => `${name}=${value.slice(0, 60)}`);

  throw Object.assign(
    new Error(
      `${response.status} ${response.statusText} from ${proxy ? "proxy" : "itunes"}: ${body} ` +
        `[${headers.join(" ")}]`,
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

const loadMusic = resilient("getMusic", catalog.getMusic);

const getItunesMusic = cached(async (id: number, country: catalog.StoreCountry) => {
  const music = await loadMusic(id, country);
  // one row per artist, so only from the store that most crawlers get
  if (music?.type === "artist" && country === "us") waitUntil(saveArtist(music));
  return music;
});

// a saved artist doesnt ask itunes until it is old, and then stays in use if itunes fails
export async function getMusic(id: number, country: catalog.StoreCountry) {
  const saved = await readArtist(id);
  if (saved?.isFresh) return saved.music;

  try {
    return await getItunesMusic(id, country);
  } catch (error) {
    if (saved) return saved.music;
    throw error;
  }
}

export const getArtistNames = cached(resilient("getArtistNames", catalog.getArtistNames));
export const searchArtists = cached(resilient("searchArtists", catalog.searchArtists));
export const searchMusic = cached(resilient("searchMusic", catalog.searchMusic));
