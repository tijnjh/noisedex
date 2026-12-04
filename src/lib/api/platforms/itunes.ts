import { upstreamFailureHeader } from "#lib/constants";
import * as worstCase from "#lib/dev/worst-case";
import * as catalog from "./itunes-catalog";
import * as server from "./itunes.server";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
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

const itunesSource = createIsomorphicFn()
  .server(() => ({ api: server, country: storeCountry(getRequestHeader("accept-language")) }))
  .client(() => ({ api: catalog, country: storeCountry(navigator.language) }));

function source() {
  const { api, country } = itunesSource();
  // dev only: ?data=worst and the other modes swap in worst-case data, see #lib/dev/worst-case
  return { api: import.meta.env.DEV ? worstCase.itunes(api) : api, country };
}

// itunes failing isn't our error, so server.ts turns the page into a 503 crawlers retry later
const flagUpstreamFailure = createIsomorphicFn()
  .server(() => setResponseHeader(upstreamFailureHeader, "1"))
  .client(() => {});

export const getMusic = async (id: number) => {
  const { api, country } = source();

  try {
    return await api.getMusic(id, country);
  } catch (error) {
    flagUpstreamFailure();
    throw error;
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
