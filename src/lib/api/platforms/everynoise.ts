import * as worstCase from "#lib/dev/worst-case";
import * as server from "./everynoise.server";
import { createServerFn } from "@tanstack/react-start";
import * as v from "valibot";

const getAllGenresFn = createServerFn().handler(() => server.getAllGenres());

const getGenreBySlugFn = createServerFn()
  .validator(v.string())
  .handler(({ data }) => server.getGenreBySlug(data));

const findSimilarGenresFn = createServerFn()
  .validator(v.string())
  .handler(({ data }) => server.findSimilarGenres(data));

const getArtistByNameFn = createServerFn()
  .validator(v.string())
  .handler(({ data }) => server.getArtistByName(data));

// dev only: ?data=worst and the other modes swap in worst-case data, see #lib/dev/worst-case
const dev = import.meta.env.DEV ? worstCase : undefined;

export const getAllGenres = async () => {
  const genres = await getAllGenresFn();
  return dev ? dev.genres(genres) : genres;
};

export const getGenreBySlug = async (input: { data: string }) => {
  const genre = await getGenreBySlugFn(input);
  return dev ? dev.genreMeta(genre) : genre;
};

export const findSimilarGenres = async (input: { data: string }) => {
  const genres = await findSimilarGenresFn(input);
  return dev ? dev.similarGenres(genres) : genres;
};

export const getArtistByName = async (input: { data: string }) => {
  const artist = await getArtistByNameFn(input);
  return dev ? dev.artistMeta(artist) : artist;
};
