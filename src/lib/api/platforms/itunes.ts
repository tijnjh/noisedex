import { isSearchEngine } from "#lib/crawlers.server";
import * as catalog from "./itunes-catalog";
import * as server from "./itunes.server";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { isbot } from "isbot";

// crawlers get server rendered (and cached) pages, people fetch from itunes in their own browser
export const ssrForCrawlers = createIsomorphicFn()
  .server(() => isbot(getRequestHeader("user-agent")))
  .client(() => false);

// the store of the most preferred language's region, like "nl" for "nl-NL,en" or "us" for "en"
function storeCountry(languages = "") {
  try {
    const region = new Intl.Locale(languages.split(/[,;]/)[0]).maximize().region;
    if (region && /^[A-Z]{2}$/.test(region)) return region.toLowerCase() as catalog.StoreCountry;
  } catch {}
  return "us";
}

const source = createIsomorphicFn()
  .server(() => ({ api: server, country: storeCountry(getRequestHeader("accept-language")) }))
  .client(() => ({ api: catalog, country: storeCountry(navigator.language) }));

// itunes refuses many lookups of our proxy, but in a sample a third of the refused pages loaded on
// the next try. only for search engines, as more lookups can also mean more refusals
const extraTries = createIsomorphicFn()
  .server(() => (isSearchEngine(getRequestHeader("user-agent")) ? 3 : 0))
  .client(() => 0);

export const getMusic = async (id: number) => {
  const { api, country } = source();

  for (let triesLeft = extraTries(); ; triesLeft--) {
    try {
      return await api.getMusic(id, country);
    } catch (error) {
      if (triesLeft <= 0 || (error as { status?: number }).status !== 403) throw error;

      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
};

export const getArtistNames = (ids: number[]) => {
  const { api, country } = source();
  return api.getArtistNames(ids, country);
};

export const searchArtists = (name: string) => {
  const { api, country } = source();
  return api.searchArtists(name, country);
};

export const searchMusic = (term: string) => {
  const { api, country } = source();
  return api.searchMusic(term, country);
};
