import type { Genre } from "#lib/api/platforms/everynoise-data";
import { sortHexColorsToGradient } from "#lib/color-sort";
import { useLocation, useNavigate } from "@tanstack/react-router";

const sorts = [
  {
    value: "popularity",
    apply: (genres: Genre[]) => genres,
  },
  {
    value: "alphabetical",
    apply: (genres: Genre[]) => [...genres].sort((a, b) => a.genreName.localeCompare(b.genreName)),
  },
  {
    value: "color",
    apply: (genres: Genre[]) => sortHexColorsToGradient(genres, (genre) => genre.style.color),
  },
] as const;

export function useGenreFilters() {
  const search = useLocation({
    select: (location) => location.search,
  }) as Record<string, unknown>;
  const navigate = useNavigate();
  const query = typeof search.q === "string" ? search.q : "";
  const sort = sorts.find((option) => option.value === search.sort) ?? sorts[0];

  function update(key: string, value: string, defaultValue: string) {
    void navigate({
      to: ".",
      search: (previous) => ({
        ...previous,
        [key]: value === defaultValue ? undefined : value,
      }),
      replace: true,
      resetScroll: false,
      // each key press and each sort click comes here. a view transition faded the whole page every
      // time, and a click during the fade went to the transition, so quick sort clicks got lost
      viewTransition: false,
    });
  }

  const sortIndex = sorts.indexOf(sort);
  const nextSort = sorts[(sortIndex + 1) % sorts.length];

  return {
    query,
    sort,
    sortIndex,
    setQuery: (value: string) => update("q", value, ""),
    nextSort,
    cycleSort: () => update("sort", nextSort.value, sorts[0].value),
  };
}
