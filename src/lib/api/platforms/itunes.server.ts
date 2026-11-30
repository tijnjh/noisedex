import { cached } from "../../cache.server";
import * as catalog from "./itunes-catalog";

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
export const searchArtists = cached(resilient("searchArtists", catalog.searchArtists));
export const searchMusic = cached(resilient("searchMusic", catalog.searchMusic));
