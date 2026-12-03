// itunes marks singles and EPs with a suffix on the collection name
export const releaseSuffix = / - (Single|EP)$/i;

export function trimItunesCollectionPostfix(collectionName: string) {
  return collectionName.replace(releaseSuffix, "");
}

export function getBigItunesArtwork({ artworkUrl100 }: { artworkUrl100: string }) {
  return artworkUrl100.replace("100x100bb", "600x600bb");
}

const availableChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export function encodeItunesId(id: number) {
  let encoded = "";

  do {
    encoded = availableChars[id % 64] + encoded;
    id = Math.floor(id / 64);
  } while (id > 0);

  return encoded;
}

export function parseItunesId(value: string) {
  if (!/^[\w-]{1,8}$/.test(value)) return;

  let id = 0;

  for (const char of value) {
    id = id * 64 + availableChars.indexOf(char);
  }

  return id;
}

export function nameSlug(name: string) {
  return name
    .normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .replace(/\(.*?\)/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

export function idSegment(id: number, name: string) {
  const slug = nameSlug(name);
  return slug ? `${encodeItunesId(id)}:${slug}` : encodeItunesId(id);
}

export function parseIdSegment(segment: string) {
  const colon = segment.indexOf(":");
  if (colon === -1) return { id: parseItunesId(segment), named: false };
  return { id: parseItunesId(segment.slice(0, colon)), named: colon < segment.length - 1 };
}
