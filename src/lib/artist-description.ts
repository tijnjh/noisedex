// the meta description of an artist page. search engines drop pages that all say the same, so it
// only has facts about this artist
export function artistDescription({
  name,
  genres,
  releases,
  similar,
}: {
  name: string;
  genres: string[];
  releases: { collectionName: string; releaseDate: string }[];
  similar: string[];
}) {
  const latest = releases.reduce<(typeof releases)[number] | undefined>(
    (newest, release) => (!newest || release.releaseDate > newest.releaseDate ? release : newest),
    undefined,
  );

  const facts = [
    genres.length && `genres: ${genres.slice(0, 5).join(", ")}`,
    latest && `latest release: ${latest.collectionName} (${latest.releaseDate.slice(0, 4)})`,
    similar.length && `similar artists: ${similar.slice(0, 3).join(", ")}`,
  ].filter(Boolean);

  return [`browse albums, tracks, and genres for ${name}`, ...facts].join("\n");
}
