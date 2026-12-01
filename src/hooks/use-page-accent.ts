import { useResolved } from "#hooks/use-resolved";
import type { PageAccent } from "#lib/page-accent";
import { useMatches } from "@tanstack/react-router";

function accentOf(loaderData: unknown) {
  if (loaderData && typeof loaderData === "object" && "accent" in loaderData) {
    return loaderData.accent as PageAccent;
  }
}

// the accent of the deepest loaded route
export function usePageAccent() {
  const accent = useMatches({
    select: (matches) =>
      matches
        .filter((match) => match.status === "success")
        .map((match) => accentOf(match.loaderData))
        .filter(Boolean)
        .at(-1),
  });

  const colors = useResolved(accent?.colors).value;

  return { artwork: accent?.artwork, ...colors };
}
