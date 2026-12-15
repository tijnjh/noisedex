import {
  albumLinks,
  artistLinks,
  genreLinks,
  spotifyAppUri,
  trackLinks,
} from "#lib/platform-links";
import { anyName, itunesId } from "#lib/test-arbitraries";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";

const viewUrl = itunesId.map((id) => `https://music.apple.com/album/${id}`);

const allLinks = fc
  .tuple(anyName, anyName, itunesId, viewUrl)
  .map(([artistName, title, id, url]) => [
    ...artistLinks(artistName, id),
    ...albumLinks({ artistName, collectionName: title, collectionViewUrl: url }),
    ...trackLinks({ artistName, trackName: title, trackViewUrl: url }),
  ]);

test("every platform link is a valid https url", () => {
  fc.assert(
    fc.property(allLinks, (links) => {
      for (const { href } of links) expect(URL.parse(href)?.protocol).toBe("https:");
    }),
  );
});

// &, # and ? must not cut the query
test("a search link searches for the whole name", () => {
  fc.assert(
    fc.property(anyName, itunesId, (name, id) => {
      const links = artistLinks(name, id);
      const search = (domain: string) =>
        new URL(links.find((link) => link.href.includes(domain))!.href).searchParams;

      expect(search("albumoftheyear").get("q")).toBe(name);
      expect(search("rateyourmusic").get("searchterm")).toBe(name);
      expect(search("bandcamp").get("q")).toBe(name);
    }),
  );
});

test("a spotify web link becomes an app uri, and nothing else does", () => {
  fc.assert(
    fc.property(anyName, fc.webUrl(), (name, other) => {
      fc.pre(!other.includes("open.spotify.com"));

      const uri = spotifyAppUri(`https://open.spotify.com/search/${encodeURIComponent(name)}`);

      expect(uri).toMatch(/^spotify:search:[^/ ]*$/);
      expect(uri).not.toContain("%20");
      expect(spotifyAppUri(other)).toBeUndefined();
    }),
  );
});

test("genre links keep only spotify links", () => {
  fc.assert(
    fc.property(
      fc.array(fc.record({ text: fc.string(), href: fc.oneof(fc.webUrl(), fc.string()) })),
      (links) => {
        for (const link of genreLinks(links))
          expect(new URL(link.href).hostname).toBe("open.spotify.com");
      },
    ),
  );
});
