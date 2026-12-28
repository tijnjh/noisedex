import { siteUrl } from "#lib/constants";

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function xmlResponse(root: "urlset" | "sitemapindex", item: "url" | "sitemap", paths: string[]) {
  const entries = paths.map((path) => `<${item}><loc>${escapeXml(siteUrl + path)}</loc></${item}>`);

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</${root}>`;

  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

export const urlsetResponse = (paths: string[]) => xmlResponse("urlset", "url", paths);

export const sitemapIndexResponse = (paths: string[]) =>
  xmlResponse("sitemapindex", "sitemap", paths);

export const artistSitemapPath = (name: string) => `/sitemaps/artists-${name}.xml`;
