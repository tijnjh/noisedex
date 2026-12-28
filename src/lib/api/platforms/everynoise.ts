import * as server from "./everynoise.server";
import { createServerFn } from "@tanstack/react-start";
import * as v from "valibot";

export const getAllGenres = createServerFn().handler(() => server.getAllGenres());

export const getGenrePage = createServerFn()
  .validator(v.string())
  .handler(({ data }) => server.getGenrePage(data));

export const getLocalizedGenres = createServerFn()
  .validator(v.string())
  .handler(({ data }) => server.getLocalizedGenres(data));

export const findSimilarGenres = createServerFn()
  .validator(v.string())
  .handler(({ data }) => server.findSimilarGenres(data));
