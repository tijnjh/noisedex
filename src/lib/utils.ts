import type { SyntheticEvent } from "react";

export function capitalizeWords(text: string) {
  return text.replace(/(?<![\p{L}\p{N}'])\p{L}/gu, (letter) => letter.toUpperCase());
}

// m:ss, or h:mm:ss from an hour up (live sets, audiobooks and sleep tracks run for hours)
export function formatMillis(millis: number): string {
  const totalSeconds = Math.trunc(millis / 1000);
  const hours = Math.trunc(totalSeconds / 3600);
  const minutes = Math.trunc(totalSeconds / 60) % 60;
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}

// a transparent pixel, swapped in for artwork that fails to load: the image keeps its box and
// shows the tile behind it instead of the broken-image icon and its alt text
const emptyImage = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function showEmptyTile(event: SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;

  image.alt = "";
  image.src = emptyImage;
  // the tile is on screen already, so the swap doesnt fade in (see fadeInOnLoad)
  image.dataset.shown = "";
}

// spread on a thumbnail <img>: one that loads after it is on the page fades in, not pops in. one
// that is already loaded when it mounts (from the cache, or before hydration) shows at once. only
// for small images: a big one can paint in parts on a slow network, and a fade from zero at the
// end would make it blink
export const fadeInOnLoad = {
  ref(image: HTMLImageElement | null) {
    if (image?.complete) image.dataset.shown = "";
  },
  onLoad(event: SyntheticEvent<HTMLImageElement>) {
    const image = event.currentTarget;
    if (image.dataset.shown !== undefined) return;

    image.dataset.shown = "";
    // the strong ease-out of the app (--ease-out in style.css)
    image.animate({ opacity: [0, 1] }, { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  },
};

// itunes gives a release date as a utc time on that day (like 1964-08-27T07:00:00Z). read it in
// utc, or in the timezone of the user it can move to the day before or after
const releaseDateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

export const formatReleaseDate = (date: string) => releaseDateFormat.format(new Date(date));

export function isoDuration(millis: number) {
  return Number.isFinite(millis) ? `PT${Math.round(millis / 1000)}S` : undefined;
}

export const words = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
