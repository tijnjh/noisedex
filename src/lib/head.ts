import { siteName, siteUrl } from "./constants";

export const absoluteUrl = (path: string) => `${siteUrl}${path}`;

interface Page {
  title: string;
  description: string;
  path: string;
}

interface Breadcrumb {
  name: string;
  path: string;
}

export function pageHead({
  title,
  description,
  path,
  breadcrumbs,
}: Page & { breadcrumbs?: Breadcrumb[] }) {
  return {
    meta: [{ title: `${title} • ${siteName}` }, { name: "description", content: description }],
    links: [{ rel: "canonical", href: absoluteUrl(path) }],
    scripts: breadcrumbs ? [breadcrumbScript(breadcrumbs)] : [],
  };
}

export function musicHead({
  artwork,
  type,
  jsonLd,
  index = true,
  ...page
}: Page & {
  artwork?: string;
  type: "music.album" | "music.song" | "profile";
  jsonLd: Record<string, unknown>;
  breadcrumbs?: Breadcrumb[];
  // false keeps an empty page out of search results
  index?: boolean;
}) {
  const { meta, links, scripts } = pageHead(page);
  const url = absoluteUrl(page.path);

  return {
    meta: [
      ...meta,
      { property: "og:type", content: type },
      { property: "og:title", content: `${page.title} • ${siteName}` },
      { property: "og:description", content: page.description },
      ...(artwork ? [{ property: "og:image", content: artwork }] : []),
      { property: "og:url", content: url },
      ...(index ? [] : [{ name: "robots", content: "noindex,follow" }]),
    ],
    links,
    scripts: [jsonLdScript({ "@id": url, url, ...jsonLd }), ...scripts],
  };
}

// the page itself comes last
const breadcrumbScript = (breadcrumbs: Breadcrumb[]) =>
  jsonLdScript({
    "@type": "BreadcrumbList",
    itemListElement: [{ name: siteName, path: "/" }, ...breadcrumbs].map(
      ({ name, path }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name,
        item: absoluteUrl(path),
      }),
    ),
  });

const jsonLdScript = (data: Record<string, unknown>) => ({
  type: "application/ld+json",
  children: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c"),
});
