import * as server from "./artist-index.server";
import { createServerFn } from "@tanstack/react-start";
import * as v from "valibot";

export const getIndexedArtist = createServerFn()
  .validator(v.number())
  .handler(({ data }) => server.getIndexedArtist(data));

export const getEverynoiseArtist = createServerFn()
  .validator(v.number())
  .handler(({ data }) => server.getEverynoiseArtist(data));
