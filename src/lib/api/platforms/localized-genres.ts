import localizedGenres from "./localized-genres.json" with { type: "json" };

const byParent = new Map<string, string[]>(Object.entries(localizedGenres));

const parents = new Map(
  [...byParent].flatMap(([parent, names]) => names.map((name) => [name, parent] as const)),
);

export const parentGenreName = (name: string) => parents.get(name);

export const localizedCount = (name: string) => byParent.get(name)?.length;
