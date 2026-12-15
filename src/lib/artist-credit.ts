import * as $itunes from "#lib/api/platforms/itunes";
import { words } from "#lib/utils";

export interface CreditedArtist {
  name: string;
  artistId?: number;
}

const creditSeparator = /\s*,\s*|\s+&\s+/;

export const nameKey = (name: string) => words(name).join(" ");

export const isJointCredit = (credit: string) => creditSeparator.test(credit);

const escapeRegExp = (text: string) => text.replace(/[\\^$.*+?()[\]{}|/-]/g, "\\$&");

const maskedName = /^\0\d+\0$/;

// itunes lists artists as "A, B & C", so names with an "&" (like "Years & Years") only clash
// with the last pair, where a known name on either side settles it
export function splitArtistCredit(credit: string, knownNames: string[] = []) {
  // empty or padded known names give empty or padded entries
  const known = [...new Set(knownNames.map((name) => name.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );

  let masked = credit;

  // only whole entries, so a known "Mike" leaves "Like Mike" alone
  known.forEach((name, i) => {
    const entry = new RegExp(
      `(?<=^|,\\s*|\\s+&\\s+)${escapeRegExp(name)}(?=$|\\s*,|\\s+&\\s)`,
      "g",
    );
    masked = masked.replace(entry, `\0${i}\0`);
  });

  const segments = masked.split(/\s*,\s*/);
  const lastPair = splitLastPair(segments.pop() ?? "");

  return [...segments, ...lastPair]
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.replace(/\0(\d+)\0/g, (_, i: string) => known[Number(i)]));
}

function splitLastPair(segment: string) {
  const parts = segment.split(/\s+&\s+/);

  if (parts.length <= 2) return parts;

  if (maskedName.test(parts[0])) return [parts[0], parts.slice(1).join(" & ")];

  if (maskedName.test(parts.at(-1)!)) return [parts.slice(0, -1).join(" & "), parts.at(-1)!];

  // can't tell which "&" splits the pair, so take them all
  return parts;
}

// itunes only ids the first artist, its full name shows where it ends
export async function resolveArtistCredit(
  credit: string,
  artistId: number,
): Promise<CreditedArtist[]> {
  if (!isJointCredit(credit)) return [{ name: credit, artistId }];

  const [firstName] = await $itunes.getArtistNames([artistId]).catch(() => []);

  const [first, ...rest] = splitArtistCredit(credit, firstName ? [firstName] : []);

  return [{ name: first, artistId }, ...rest.map((name) => ({ name }))];
}
