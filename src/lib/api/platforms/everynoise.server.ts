import { cached, day } from "../../cache.server";
import { genreNameToSlug, type Genre, type GenreMeta } from "./everynoise-data";
import uFuzzy from "@leeoniya/ufuzzy";
import { isResponseError, up } from "up-fetch";

// pinned so jsdelivr caches it, and so the data only changes when we deploy
const everynoiseDataCommit = "6a0c6b6c48b365f2afd85e3e5a8aaed92262e48b";

const jsdelivrFetch = up(fetch, () => ({
  timeout: 4000,
  baseUrl: `https://cdn.jsdelivr.net/gh/tijnjh/everynoise-json@${everynoiseDataCommit}/data-min`,
}));

const githubFetch = up(fetch, () => ({
  timeout: 4000,
  baseUrl: `https://raw.githubusercontent.com/tijnjh/everynoise-json/${everynoiseDataCommit}/data-min`,
}));

const isMissing = (error: unknown) => isResponseError(error) && error.status === 404;

// jsdelivr refuses some files, as the repo is over its size limit of 50 MB. github has them all
const everynoiseFetch = <T>(path: string) =>
  jsdelivrFetch<T>(path).catch((error) => {
    if (isMissing(error)) throw error;
    return githubFetch<T>(path);
  });

async function fetchIfExists<T>(path: string) {
  try {
    return await everynoiseFetch<T>(path);
  } catch (error) {
    if (isMissing(error)) return;
    throw error;
  }
}

export const getAllGenres = cached(() => everynoiseFetch<Genre[]>("/genres.json"), day);

export const getGenreBySlug = cached(
  (genreSlug: string) => fetchIfExists<GenreMeta>(`/genres/${genreSlug}.json`),
  day,
);

const fuzzy = new uFuzzy({ intraMode: 1, intraIns: 1 });

// the five genres whose slug looks the most like the given one
export async function findSimilarGenres(genreSlug: string) {
  const genres = await getAllGenres();
  const slugs = genres.map((genre) => genreNameToSlug(genre.genreName));

  const [matches, info, order] = fuzzy.search(slugs, genreSlug);
  // ranking is skipped when there are too many matches, so fall back to haystack order
  const ranked = info ? order.map((i) => info.idx[i]) : (matches ?? []);

  return ranked.slice(0, 5).map((i) => genres[i]);
}
