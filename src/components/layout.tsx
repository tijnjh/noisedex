import { Header } from "#components/header";
import { usePageAccent } from "#hooks/use-page-accent";
import { scrollRegions } from "#lib/scroll-regions";
import { cn } from "cn";
import * as m from "motion/react-m";
import { useState, type CSSProperties, type ReactNode, type UIEvent } from "react";

export function Layout({
  title,
  titleClassName,
  titleVt,
  children,
  artwork,
  portrait,
  leading,
  trailing,
}: {
  title?: string;
  titleClassName?: string;
  // view transition name of the title in the header
  titleVt?: string;
  // one full-size pane
  children?: ReactNode;
  // or without children, a sidebar (artwork, title, `leading`) next to a `trailing` content pane
  artwork?: { src: string; alt: string; vt?: string };
  // a smaller image above the title, for pages without square artwork
  portrait?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
}) {
  const { color } = usePageAccent();

  // once the big title scrolls out of view, it moves into the header
  const [atTop, setAtTop] = useState(true);

  function handleScroll(e: UIEvent) {
    // the cover is 72px smaller below md
    const coverHeight = matchMedia("(width >= 48rem)").matches ? 432 : 360;
    const titleHeight = artwork ? coverHeight : portrait ? 210 : 60;

    setAtTop(e.currentTarget.scrollTop < titleHeight);
  }

  return (
    <div
      className="relative isolate grid grid-rows-[minmax(0,1fr)_min-content] overflow-hidden md:grid-rows-[min-content_minmax(0,1fr)]"
      style={{ "--page-accent": color } as CSSProperties}
    >
      <div data-page-backdrop aria-hidden="true" />

      <Header
        title={atTop ? undefined : title}
        titleClassName={titleClassName}
        titleVt={titleVt}
        collapsed={!atTop}
      />

      {children ? (
        <main data-scroll-restoration-id={scrollRegions.page} className="min-h-0 overflow-hidden">
          {children}
        </main>
      ) : (
        // one scrolling stack on small screens, two scrolling columns on large ones
        <main
          data-scroll-restoration-id={scrollRegions.page}
          onScroll={handleScroll}
          className="grid h-full grid-cols-1 gap-6 overflow-y-auto px-3 max-lg:content-start max-md:pt-15 lg:grid-cols-[auto_1fr] lg:overflow-hidden"
        >
          <div
            data-scroll-restoration-id={scrollRegions.sidebar}
            onScroll={handleScroll}
            className="flex w-full flex-col gap-6 lg:min-h-0 lg:w-115 lg:scrollbar-gutter-stable lg:overflow-y-auto lg:pr-3 lg:pb-6 xl:w-172"
          >
            {artwork && (
              <img
                style={{ viewTransitionName: artwork.vt }}
                src={artwork.src}
                alt={artwork.alt}
                className="mx-auto mt-6 aspect-square w-full max-w-72 shadow-[0_24px_48px_-24px_color-mix(in_oklab,var(--page-accent,black)_70%,black)] md:max-w-90 lg:ml-0"
                width={600}
                height={600}
              />
            )}

            {/* hidden until an image arrives; -mb-6 keeps the usual space above the title */}
            {portrait && <div className="mt-6 -mb-6 hidden has-[img]:block">{portrait}</div>}

            <m.h1
              animate={{ opacity: atTop ? 1 : 0 }}
              // the header title has it once scrolled, two of the same name break the transition
              style={{ viewTransitionName: atTop ? titleVt : undefined }}
              className={cn(
                "mt-6 text-4xl font-bold text-balance [text-box-edge:cap_alphabetic] [text-box-trim:trim-both] max-md:mt-7 md:text-5xl",
                titleClassName,
              )}
            >
              {title}
            </m.h1>

            {leading}
          </div>

          {trailing}
        </main>
      )}
    </div>
  );
}

// the `trailing` pane of a two-column layout
// the heading of a content pane, like "discography" or "tracks"
export function PaneTitle({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <h2 className={cn("flex h-9 shrink-0 items-center text-xl font-semibold", className)}>
      {children}
    </h2>
  );
}

export function ContentPane({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      data-scroll-restoration-id={scrollRegions.content}
      className={cn(
        "flex min-w-0 flex-col gap-3 lg:scrollbar-gutter-stable lg:overflow-y-auto lg:pr-3",
        className,
      )}
    >
      {children}
    </section>
  );
}
