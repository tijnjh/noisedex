import { AsyncContent } from "#components/async-content";
import { Chip } from "#components/chip";
import { artistParams, musicLink } from "#lib/music-links";
import { splitArtistCredit, type CreditedArtist } from "#lib/artist-credit";
import { Link, linkOptions } from "@tanstack/react-router";

export function ArtistChip({
  name,
  artistId,
  vt,
}: CreditedArtist & {
  vt?: string;
}) {
  return (
    <Chip vt={vt ? { title: vt } : undefined} {...artistLink(name, artistId)}>
      {name}
    </Chip>
  );
}

export function ArtistLink({ name, artistId, vt }: CreditedArtist & { vt?: string }) {
  return (
    <Link {...artistLink(name, artistId)} style={{ viewTransitionName: vt }} className="link">
      {name}
    </Link>
  );
}

function artistLink(name: string, artistId?: number) {
  return artistId
    ? musicLink(artistParams({ artistId, artistName: name }))
    : { ...linkOptions({ to: "/search", search: { q: name, lucky: true } }), rel: "nofollow" };
}

export function ArtistChips({
  credit,
  artists,
  vt,
  variant = "chip",
}: {
  credit: string;
  artists: Promise<CreditedArtist[]>;
  vt?: string;
  // plain text links instead of chips
  variant?: "chip" | "link";
}) {
  const sample: CreditedArtist[] = splitArtistCredit(credit).map((name) => ({ name }));

  return (
    <AsyncContent promise={artists} sample={sample} label="Loading artists">
      {(artists) => (
        <div className="flex flex-wrap gap-3">
          {artists.map((artist, i) =>
            variant === "link" ? (
              <ArtistLink key={artist.name} {...artist} vt={i === 0 ? vt : undefined} />
            ) : (
              <ArtistChip key={artist.name} {...artist} vt={i === 0 ? vt : undefined} />
            ),
          )}
        </div>
      )}
    </AsyncContent>
  );
}
