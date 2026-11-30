import type { ResultAlbum } from "itunes-store-api";

const monthFormatter = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });

export function buildReleaseTimeline(releases: ResultAlbum[]) {
  const sorted = [...releases].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));

  const years: {
    year: number;
    entries: { release: ResultAlbum; month?: string; dateTime: string }[];
  }[] = [];

  sorted.forEach((release, index) => {
    const date = new Date(release.releaseDate);
    const dateTime = release.releaseDate.slice(0, 7);
    const year = date.getUTCFullYear();
    const newMonth = index === 0 || sorted[index - 1].releaseDate.slice(0, 7) !== dateTime;

    if (years.at(-1)?.year !== year) years.push({ year, entries: [] });

    years.at(-1)!.entries.push({
      release,
      month: newMonth ? monthFormatter.format(date).toLowerCase() : undefined,
      dateTime,
    });
  });

  return years;
}
