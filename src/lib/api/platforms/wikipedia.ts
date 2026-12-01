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
export function getArticle(subject: Subject) {
  const summary = getSummaryFn({ data: subject }).catch((error) => {
    console.error("Wikipedia lookup failed", error);
    return null;
  });

  const genres =
    subject.kind === "genre"
      ? Promise.resolve([])
      : summary
          .then((article) => (article ? getGenresFn({ data: article.title }) : []))
          .catch((error) => {
            console.error("Wikipedia genres failed", error);
            return [];
          });

  return { summary, genres };
}
