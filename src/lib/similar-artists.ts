import type { Artist } from "#lib/api/platforms/everynoise-data";

const shownArtists = 12;

// the artists that everynoise draws the closest to this one on a genre page
export function nearestArtists(id: number, artists: Artist[]) {
  const origin = artists.find((artist) => artist.itunesId === id)?.positioning;
  if (!origin) return [];

  const nearest = new Map<number, { artistId: number; name: string; distance: number }>();

  for (const { itunesId, artistName, positioning } of artists) {
    if (!itunesId || itunesId === id || !positioning) continue;

    const distance = Math.hypot(positioning.top - origin.top, positioning.left - origin.left);
    // two spotify artists can share an itunes id
    if (distance < (nearest.get(itunesId)?.distance ?? Infinity)) {
      nearest.set(itunesId, { artistId: itunesId, name: artistName, distance });
    }
  }

  return [...nearest.values()]
    .sort((a, b) => a.distance - b.distance)
    .slice(0, shownArtists)
    .map(({ artistId, name }) => ({ artistId, name }));
}
