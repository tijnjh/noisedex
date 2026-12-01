import { extractArtworkColors } from "./artwork-color.server";
import { createServerFn } from "@tanstack/react-start";
import * as v from "valibot";

interface AccentColors {
  color?: string;
  // the plain page background behind the accent gradients
  background?: string;
  // the top gradient passes through it on the way from color to background
  middle?: string;
}

// every loader returns one as `accent`, so the root can tint the page without knowing the route
export interface PageAccent {
  // shown as the favicon
  artwork?: string;
  colors: AccentColors | Promise<AccentColors | undefined>;
}

const getArtworkColors = createServerFn()
  .validator(v.string())
  .handler(({ data }) => extractArtworkColors(data));

export function artworkAccent(artworkUrl: string): PageAccent {
  return {
    artwork: artworkUrl,
    colors: getArtworkColors({ data: artworkUrl }).catch(() => undefined),
  };
}
