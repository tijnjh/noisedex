import { usePageAccent } from "#hooks/use-page-accent";
import logoSvg from "../assets/favicon.svg?raw";
import logoUrl from "../assets/favicon.svg?url";

function coloredLogo(color?: string) {
  if (!color) return logoUrl;
  const svg = logoSvg
    .replace(/<style>.*?<\/style>/s, "")
    .replace('fill="#18181b"', `fill="${color}"`);
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// favicon and browser theme-color, both tinted with the current page's accent color
export function AccentHead() {
  const { artwork, color } = usePageAccent();

  return (
    <>
      <link
        rel="icon"
        href={artwork ?? coloredLogo(color)}
        type={artwork ? undefined : "image/svg+xml"}
      />

      {color ? (
        <meta name="theme-color" content={color} />
      ) : (
        <>
          <meta name="theme-color" media="(prefers-color-scheme: light)" content="#e4e4e7" />
          <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#27272a" />
        </>
      )}
    </>
  );
}
