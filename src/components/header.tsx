import { useGenreFilters } from "#hooks/use-genre-filters";
import { playOnHoverAtom } from "#lib/playback";
import { Link, useMatch, useNavigate } from "@tanstack/react-router";
import { cn } from "cn";
import { hapticTrigger } from "ios-haptics";
import { useAtom } from "jotai";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useState, type ReactNode } from "react";
import { BookmarkIcon } from "./icons/BookmarkIcon";
import { IconStack } from "./icon-stack";
import { PaletteIcon } from "./icons/PaletteIcon";
import { SearchIcon } from "./icons/SearchIcon";
import { LetterASquareIcon } from "./icons/LetterASquareIcon";
import { FireIcon } from "./icons/FireIcon";
import { usePopover } from "./popover";
import { LogoGlyph } from "./logo-glyph";
import { Switch } from "./switch";

interface HeaderProps {
  title?: string;
  titleClassName?: string;
  titleVt?: string;
  collapsed?: boolean;
}

export function Header({ collapsed, ...titleProps }: HeaderProps) {
  const [playOnHover, setPlayOnHover] = useAtom(playOnHoverAtom);

  return (
    // on phones this is the bottom bar, so it keeps clear of the home indicator
    <header className="grid grid-cols-1 gap-3 p-3 max-md:order-last max-md:pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:grid-cols-4">
      <div className="flex items-center gap-3 truncate">
        <Logo collapsed={collapsed} />
        <PageTitle {...titleProps} />

        <SavedLink className="ml-auto md:hidden" />
      </div>

      <SearchBar />

      <div className="flex items-center justify-end gap-3 max-md:hidden">
        <label
          data-cuelume-toggle
          className="flex h-full cursor-pointer items-center gap-3 select-none pointer-coarse:hidden"
        >
          play on hover
          <Switch checked={playOnHover} onCheckedChange={setPlayOnHover} />
        </label>

        <SavedLink />
      </div>
    </header>
  );
}

function SavedLink({ className }: { className?: string }) {
  return (
    <Link
      to="/saved"
      aria-label="Saved for later"
      title="saved for later"
      // swap btn for btn-inverse; with both applied .btn's background wins and hides the icon
      className={cn("size-9 shrink-0 justify-center px-0", className)}
      activeProps={{ className: "btn-inverse" }}
      inactiveProps={{ className: "btn" }}
    >
      <BookmarkIcon className="size-5 shrink-0" aria-hidden="true" />
    </Link>
  );
}

function Logo({ collapsed = false }: { collapsed?: boolean }) {
  const [isHovering, setIsHovering] = useState(false);
  const expanded = !collapsed || isHovering;

  return (
    <Link
      to="/"
      className="text-2xl transition-opacity duration-100 ease-out hover:opacity-75 active:opacity-50"
    >
      {/* a mouse only: a tap fires mouseenter too, and the logo stayed open until the next tap
          somewhere else */}
      <div
        className="group flex *:overflow-hidden"
        onPointerEnter={(event) => event.pointerType === "mouse" && setIsHovering(true)}
        onPointerLeave={(event) => event.pointerType === "mouse" && setIsHovering(false)}
      >
        <span style={{ viewTransitionName: "header-title-n" }}>
          <LogoGlyph part="n" />
        </span>
        <CollapsibleLetters show={expanded} vt="header-title-oise">
          <LogoGlyph part="oise" />
        </CollapsibleLetters>
        <span style={{ viewTransitionName: "header-title-d" }}>
          <LogoGlyph part="d" />
        </span>
        <CollapsibleLetters show={expanded} vt="header-title-ex">
          <LogoGlyph part="ex" />
        </CollapsibleLetters>
      </div>

      <span className="sr-only">noisedex</span>
    </Link>
  );
}

function CollapsibleLetters({
  show,
  vt,
  children,
}: {
  show: boolean;
  vt: string;
  children: ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <m.span
          key={vt}
          initial={{ width: 0 }}
          animate={{ width: "auto" }}
          exit={{ width: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          style={{ viewTransitionName: vt }}
        >
          {children}
        </m.span>
      )}
    </AnimatePresence>
  );
}

function PageTitle({ title, titleClassName, titleVt }: HeaderProps) {
  return (
    <AnimatePresence>
      {title && (
        <m.div
          className="flex items-center gap-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          &bull;
          <h1
            style={{ viewTransitionName: titleVt }}
            className={cn("truncate text-2xl", titleClassName)}
          >
            {title}
          </h1>
        </m.div>
      )}
    </AnimatePresence>
  );
}

// on the homepage the search bar doubles as the genre filter
function SearchBar() {
  // the route that renders this header, not the location: the location changes when a navigation
  // starts, so the bar changed to the shape of the next page while the old page still showed
  const isHomepage = useMatch({
    strict: false,
    shouldThrow: false,
    select: (match) => match.routeId === "/",
  });
  const filters = useGenreFilters();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState(filters.query);
  const value = isHomepage ? filters.query : searchTerm;
  const setValue = isHomepage ? filters.setQuery : setSearchTerm;

  return (
    <form
      style={{ viewTransitionName: "search" }}
      className="flex grow gap-3 md:col-span-2"
      onSubmit={(e) => {
        e.preventDefault();
        const query = value.trim();
        if (!query) return;
        void navigate({ to: "/search", search: { q: query } });
      }}
    >
      {isHomepage && <SortButton filters={filters} />}

      <input
        value={value}
        onChange={(e) => setValue(e.currentTarget.value)}
        required
        aria-label={
          isHomepage
            ? "Filter genres; press Enter to search artists, albums, and tracks"
            : "Search artists, albums, and tracks"
        }
        className="h-9 min-w-0 grow surface px-3"
        name="q"
        enterKeyHint="search"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder={
          isHomepage ? "filter genres, enter to search" : "look up an artist, album, or track"
        }
      />

      <button
        data-cuelume-tap
        type="submit"
        aria-label="Search"
        className="btn-inverse size-9 justify-center px-0"
      >
        <SearchIcon className="size-5 shrink-0" aria-hidden="true" />
      </button>
    </form>
  );
}

const sortIcons = [
  <FireIcon key="popularity" className="size-5" />,
  <LetterASquareIcon key="alphabetical" className="size-5" />,
  <PaletteIcon key="color" className="size-5" />,
];

// cycles the homepage genre order; the popover names the current and next order
function SortButton({ filters }: { filters: ReturnType<typeof useGenreFilters> }) {
  const { props, popover } = usePopover(
    <p>
      sorted by {filters.sort.value}. click to sort by {filters.nextSort.value}.
    </p>,
  );

  return (
    <>
      <button
        {...props}
        ref={hapticTrigger}
        data-cuelume-select
        type="button"
        onClick={filters.cycleSort}
        aria-label={`Sorted by ${filters.sort.value}; sort by ${filters.nextSort.value}`}
        className="btn size-9 shrink-0 justify-center px-0"
      >
        <IconStack icons={sortIcons} active={filters.sortIndex} />
      </button>

      {popover}
    </>
  );
}
