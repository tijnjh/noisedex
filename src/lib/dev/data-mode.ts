import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestUrl } from "@tanstack/react-start/server";

// dev only. `?data=worst` (or empty, one, huge) runs every api result through ./worst-case.ts,
// and the toggle at the bottom of the page switches between them
export const dataModes = ["demo", "worst", "empty", "one", "huge"] as const;

export type DataMode = (typeof dataModes)[number];

const parseMode = (value: string | null): DataMode =>
  dataModes.find((mode) => mode === value) ?? "demo";

// the page url on the server too, so server rendered pages get the same data as the browser
export const getDataMode = createIsomorphicFn()
  .server(() => parseMode(getRequestUrl().searchParams.get("data")))
  .client(() => parseMode(new URLSearchParams(location.search).get("data")));

// a search middleware for the root route: links and redirects keep ?data=, so the whole app stays
// in one mode
export function keepDataMode({
  search,
  next,
}: {
  search: Record<string, unknown>;
  next: (search: Record<string, unknown>) => Record<string, unknown>;
}) {
  const result = next(search);
  return "data" in search && !("data" in result) ? { ...result, data: search.data } : result;
}
