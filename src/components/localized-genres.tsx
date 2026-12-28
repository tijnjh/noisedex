import { GenreChip } from "#components/genre-chip";
import { GlobeIcon } from "#components/icons/GlobeIcon";
import { XIcon } from "#components/icons/XIcon";
import { Spinner } from "#components/spinner";
import * as $everynoise from "#lib/api/platforms/everynoise";
import type { Genre } from "#lib/api/platforms/everynoise-data";
import { Drawer } from "@base-ui/react/drawer";
import { Popover } from "@base-ui/react/popover";
import { useMediaQuery } from "@base-ui/react/unstable-use-media-query";
import { Await } from "@tanstack/react-router";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "cn";
import { hapticTrigger } from "ios-haptics";
import { Suspense, useRef, useState, type MouseEvent } from "react";

const loaded = new Map<string, Promise<Genre[] | undefined>>();

function load(genreName: string) {
  let genres = loaded.get(genreName);
  if (!genres) {
    genres = $everynoise.getLocalizedGenres({ data: genreName }).catch(() => {
      // the next time it opens it tries again
      loaded.delete(genreName);
      return undefined;
    });
    loaded.set(genreName, genres);
  }
  return genres;
}

// closes the popover that opened last. a press outside doesnt always close it, and then a second one
// opened on top
let closeLast: (() => void) | undefined;

// the globe on a genre chip: opens the versions of the genre from one place or language, like german
// rock for rock. a popover, or a bottom sheet on small screens
export function LocalizedGenres({ genreName, count }: { genreName: string; count: number }) {
  const [open, setOpen] = useState(false);
  const popup = useRef<HTMLDivElement>(null);
  // the md breakpoint of tailwind
  const isSmall = useMediaQuery("(width < 48rem)", {});

  const changeOpen = (next: boolean) => {
    if (next) {
      closeLast?.();
      closeLast = () => setOpen(false);
    }
    setOpen(next);
  };

  const trigger = {
    ref: hapticTrigger,
    "data-cuelume-toggle": true,
    "aria-label": `Localized ${genreName} genres`,
    title: `${count} localized ${count === 1 ? "genre" : "genres"}`,
    onPointerEnter: () => void load(genreName),
    className: cn(open ? "btn-inverse" : "btn", "size-control shrink-0 justify-center px-0"),
    children: <GlobeIcon className="size-5" aria-hidden="true" />,
  };

  const popupProps = {
    ref: popup,
    // not the first chip: a focused chip opens its track card
    initialFocus: popup,
    // a link that opened its page prevented the default. one opened in a new tab did not
    onClick: (event: MouseEvent) => event.defaultPrevented && setOpen(false),
  };

  const title = `localized ${genreName}`;

  if (isSmall) {
    return (
      <Drawer.Root open={open} onOpenChange={changeOpen}>
        <Drawer.Trigger {...trigger} />

        <Drawer.Portal>
          <Drawer.Backdrop className="fixed inset-0 z-50 min-h-dvh bg-black opacity-[calc(0.5*(1-var(--drawer-swipe-progress)))] transition-opacity duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:opacity-0 data-swiping:duration-0" />
          <Drawer.Viewport className="fixed inset-0 z-50 flex items-end">
            {/* the bottom 3rem hangs below the screen, so a swipe up shows no gap under the sheet */}
            <Drawer.Popup
              {...popupProps}
              className="-mb-12 flex max-h-[calc(80dvh+3rem)] min-h-[calc(50dvh+3rem)] w-full transform-[translateY(var(--drawer-swipe-movement-y))] flex-col surface border-x-0 border-b-0 pb-[calc(3rem+env(safe-area-inset-bottom,0px))] transition-[transform,opacity] duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] outline-none data-ending-style:transform-[translateY(calc(100%-3rem+2px))] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:transform-[translateY(calc(100%-3rem+2px))] data-swiping:duration-0 data-swiping:select-none motion-reduce:data-ending-style:transform-none motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:transform-none motion-reduce:data-starting-style:opacity-0"
            >
              <div aria-hidden="true" className="mx-auto mt-3 h-1 w-12 shrink-0 bg-current/25" />

              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-current/10 p-3">
                <Drawer.Title className="truncate font-normal">{title}</Drawer.Title>
                <Drawer.Close
                  data-cuelume-close
                  aria-label="Close"
                  className="btn size-control shrink-0 justify-center px-0"
                >
                  <XIcon className="size-5" aria-hidden="true" />
                </Drawer.Close>
              </div>

              <Content genreName={genreName} />
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  return (
    <Popover.Root open={open} onOpenChange={changeOpen}>
      <Popover.Trigger {...trigger} />

      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={12} collisionPadding={12} className="z-50">
          <Popover.Popup
            {...popupProps}
            className="flex max-h-[min(26rem,var(--available-height))] w-80 max-w-(--available-width) origin-(--transform-origin) flex-col surface transition-[opacity,scale] duration-125 ease-out outline-none data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:data-starting-style:scale-100"
          >
            <Popover.Title className="shrink-0 px-3 pt-3 font-normal">{title}</Popover.Title>

            <Content genreName={genreName} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Content({ genreName }: { genreName: string }) {
  return (
    <Suspense fallback={<Spinner className="m-3 size-5" />}>
      <Await promise={load(genreName)}>
        {(genres) =>
          genres ? (
            <List genres={genres} />
          ) : (
            <p role="status" className="p-3">
              couldn't load these genres
            </p>
          )
        }
      </Await>
    </Suspense>
  );
}

const rowHeight = 36;
const gap = 12;

// virtual, as pop and indie rock have hundreds
function List({ genres }: { genres: Genre[] }) {
  const parent = useRef<HTMLDivElement>(null);

  // oxlint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: genres.length,
    getScrollElement: () => parent.current,
    estimateSize: () => rowHeight,
    gap,
    paddingStart: gap,
    paddingEnd: gap,
    overscan: 6,
  });

  return (
    <div ref={parent} className="min-h-0 overflow-y-auto overscroll-contain px-3">
      <ul className="relative" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map(({ index, start }) => (
          <li
            key={genres[index].genreName}
            className="absolute inset-x-0"
            style={{ transform: `translateY(${start}px)` }}
          >
            <GenreChip genre={genres[index]} />
          </li>
        ))}
      </ul>
    </div>
  );
}
