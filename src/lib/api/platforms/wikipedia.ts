import * as worstCase from "#lib/dev/worst-case";
import { getGenres, getSummary, type Subject } from "./wikipedia.server";
import { createServerFn } from "@tanstack/react-start";
import * as v from "valibot";

export interface WikipediaSummary {
  title: string;
  extract: string;
  url: string;
  image?: { src: string; width: number; height: number };
}

const subjectSchema = v.variant("kind", [
  v.object({ kind: v.literal("artist"), name: v.string() }),
  v.object({ kind: v.literal("genre"), name: v.string() }),
  v.object({ kind: v.literal("album"), name: v.string(), artist: v.string() }),
]) satisfies v.GenericSchema<Subject>;

const getSummaryFn = createServerFn()
  .validator(subjectSchema)
  .handler(({ data }) => getSummary(data));

const getGenresFn = createServerFn()
  .validator(v.string())
  .handler(({ data }) => getGenres(data));

// never rejects. it logs failures and returns no article or no genres
// genre pages dont show genres, so a genre skips that request
// dev only: ?data=worst and the other modes swap in worst-case data, see #lib/dev/worst-case
const dev = import.meta.env.DEV ? worstCase : undefined;

export function getArticle(subject: Subject) {
  const summary = getSummaryFn({ data: subject })
    .catch((error) => {
      console.error("Wikipedia lookup failed", error);
      return null;
    })
    .then((summary) => (dev ? dev.wikipediaSummary(summary, subject.kind) : summary));

  const genres =
    subject.kind === "genre"
      ? Promise.resolve([])
      : summary
          .then((article) => (article ? getGenresFn({ data: article.title }) : []))
          .catch((error) => {
            console.error("Wikipedia genres failed", error);
            return [];
          })
          .then((names) => (dev ? dev.wikipediaGenreNames(names) : names));

  return { summary, genres };
}
