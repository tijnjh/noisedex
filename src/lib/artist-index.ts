// the layout of public/artist-index, shared by the script that builds it and the server that reads it

export const artistIndexPath = "/artist-index";

// about 1,700 artists and 60 KB per file, so a page parses little to find one artist
export const artistShardCount = 256;
export const artistShard = (id: number) => id % artistShardCount;

// itunes id -> name and indexes into genres.json, the main genre first
export type ArtistIndexShard = Record<string, [name: string, ...genres: number[]]>;

export type SitemapArtist = [id: number, name: string];

// google reads at most 50,000 urls per sitemap
export const sitemapUrlLimit = 50_000;
