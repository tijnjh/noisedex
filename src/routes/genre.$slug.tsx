import { ChevronDownIcon } from "#components/icons/ChevronDownIcon";
import { GlobeIcon } from "#components/icons/GlobeIcon";
import { MicIcon } from "#components/icons/MicIcon";
import { PaletteIcon } from "#components/icons/PaletteIcon";
import { usePopover } from "#components/popover";
import { Chip } from "#components/chip";
import { GenreChip } from "#components/genre-chip";
import { ContentPane, Layout } from "#components/layout";
import { PlatformLinks } from "#components/platform-links";
import { PlayAction } from "#components/play-action";
import { useExampleTrackHover } from "#components/play-button";
import { StatusPage } from "#components/status-page";
import { WikipediaDescription } from "#components/wikipedia-description";
import * as $everynoise from "#lib/api/platforms/everynoise";
import { genreNameToSlug, type Artist, type Genre } from "#lib/api/platforms/everynoise-data";
import * as $wikipedia from "#lib/api/platforms/wikipedia";
import { siteName } from "#lib/constants";
import { pageHead } from "#lib/head";
import { artistParams, musicLink } from "#lib/music-links";
import type { PageAccent } from "#lib/page-accent";
import { genreLinks } from "#lib/platform-links";
import { previewPlayback } from "#lib/playback";
import { sortByColorSimilarity } from "#lib/color-sort";
import { capitalizeWords } from "#lib/utils";
import { cn } from "cn";
import { createFileRoute, Link, linkOptions, notFound, redirect } from "@tanstack/react-router";
import { hapticTrigger } from "ios-haptics";
import { LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";
import { useMemo, useRef, useState } from "react";

export const Route = createFileRoute("/genre/$slug")({
  loader: async ({ params }) => {
    if (!/^[a-z0-9]+$/.test(params.slug)) throw await genreNotFound(params.slug);

    const genre = await $everynoise.getGenrePage({ data: params.slug });

    // wikipedia often says "folk music" where everynoise just has "folk"
    if (!genre && params.slug.endsWith("music")) {
      throw redirect({ to: "/genre/$slug", params: { slug: params.slug.slice(0, -5) } });
    }
    if (!genre) throw await genreNotFound(params.slug);

    return {
      ...genre,
      accent: { colors: { color: genre.style?.color } } satisfies PageAccent,
      wikipediaGenre: $wikipedia.getArticle({ kind: "genre", name: genre.genreName }).summary,
    };
  },
  head: ({ loaderData, params }) =>
    pageHead({
      title: `${capitalizeWords(loaderData?.genreName ?? "Genre")} artists`,
      description: `Explore ${loaderData?.genreName ?? "this genre"} artists and related music genres on ${siteName}.`,
      path: `/genre/${params.slug}`,
      breadcrumbs: loaderData && [{ name: loaderData.genreName, path: `/genre/${params.slug}` }],
    }),
  component: RouteComponent,
  notFoundComponent: ({ data }) => <GenreNotFound suggestions={data as Genre[]} />,
});

const loadLayoutFeatures = () => import("#lib/motion-max").then((module) => module.default);

async function genreNotFound(slug: string) {
  return notFound({ data: await $everynoise.findSimilarGenres({ data: slug }) });
}

function GenreNotFound({ suggestions }: { suggestions: Genre[] }) {
  return (
    <StatusPage
      code="404"
      title="genre not found"
      extra={
        suggestions.length > 0 && (
          <section className="flex w-full flex-col gap-3">
            <h2 className="section-divider">did you mean one of these?</h2>
            {suggestions.map((genre) => (
              <GenreChip key={genre.genreName} genre={genre} />
            ))}
          </section>
        )
      }
    >
      <p>there's no genre at this address. try searching for it instead.</p>
    </StatusPage>
  );
}

function RouteComponent() {
  const genre = Route.useLoaderData();

  return (
    <Layout
      title={genre.genreName}
      titleClassName="capitalize"
      aboveTitle={
        genre.parentName && (
          <Link
            to="/genre/$slug"
            params={{ slug: genreNameToSlug(genre.parentName) }}
            aria-label={`Parent genre: ${genre.parentName}`}
            title="parent genre"
            className="flex link items-center gap-2 capitalize"
          >
            <GlobeIcon className="size-5 shrink-0" aria-hidden="true" />
            {genre.parentName}
          </Link>
        )
      }
      leading={
        <div className="flex flex-col gap-6 lg:mb-32">
          <div className="flex flex-col has-data-wikipedia-article:gap-6">
            <div className="flex flex-wrap justify-between gap-3">
              <PlatformLinks links={genreLinks(genre.links)} />

              <PlayAction
                playback={
                  genre.preview && { track: previewPlayback(genre.preview), note: "example track" }
                }
              />
            </div>

            <WikipediaDescription summary={genre.wikipediaGenre} placeholder={false} />
          </div>

          {genre.relatedGenres.length > 0 && (
            <>
              <span className="section-divider">related genres</span>

              <div className="cool-grid">
                {genre.relatedGenres.map((genre) => (
                  <GenreChip key={genre.genreName} genre={genre} />
                ))}
              </div>
            </>
          )}

          {genre.localizedGenres.length > 0 && (
            // keyed, so the next genre starts collapsed
            <LocalizedSection key={genre.genreName} genres={genre.localizedGenres} />
          )}
        </div>
      }
      trailing={<GenreArtists artists={genre.artists} />}
    />
  );
}

// large screens show them all, in their own column. on small ones the artists come after, so there
// it starts with twelve
function LocalizedSection({ genres }: { genres: Genre[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <h2 className="section-divider">localized genres</h2>

      <div className={cn("cool-grid", !open && "max-lg:[&>:nth-child(n+13)]:hidden")}>
        {genres.map((genre) => (
          <GenreChip key={genre.genreName} genre={genre} />
        ))}
      </div>

      {genres.length > 12 && !open && (
        <button
          ref={hapticTrigger}
          data-cuelume-toggle
          type="button"
          className="btn self-start lg:hidden"
          onClick={() => setOpen(true)}
        >
          <ChevronDownIcon className="size-5 shrink-0" aria-hidden="true" />
          show all {genres.length}
        </button>
      )}
    </>
  );
}

function GenreArtists({ artists }: { artists: Artist[] }) {
  const [anchorId, setAnchorId] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const sorted = useMemo(() => {
    const anchor = artists.find((artist) => artist.spotifyId === anchorId);
    if (!anchor) return artists;

    const rest = artists.filter((artist) => artist !== anchor);
    return [
      anchor,
      ...sortByColorSimilarity(rest, anchor.style.color, (artist) => artist.style.color),
    ];
  }, [artists, anchorId]);

  const toggleAnchor = (id: string) => {
    setAnchorId((current) => (current === id ? null : id));

    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.current?.scrollIntoView({
      block: "nearest",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <ContentPane label="Artists in this genre">
      <h2 ref={heading} className="section-divider scroll-mt-3">
        artists in this genre
      </h2>

      {!artists.length && <p role="status">no artists found</p>}

      <LazyMotion features={loadLayoutFeatures} strict>
        <MotionConfig reducedMotion="user">
          <div className="mb-32 grid grid-cols-responsive gap-3">
            {sorted.map((artist) => (
              <m.div
                key={artist.spotifyId}
                layout="position"
                transition={{ layout: { duration: 0.35, ease: [0.23, 1, 0.32, 1] } }}
                className="min-w-0"
              >
                <ArtistChip
                  artist={artist}
                  anchored={artist.spotifyId === anchorId}
                  onAnchor={() => toggleAnchor(artist.spotifyId)}
                />
              </m.div>
            ))}
          </div>
        </MotionConfig>
      </LazyMotion>
    </ContentPane>
  );
}

function ArtistChip({
  artist,
  anchored,
  onAnchor,
}: {
  artist: Artist;
  anchored: boolean;
  onAnchor: () => void;
}) {
  const hover = useExampleTrackHover(artist.preview);
  const label = anchored ? "back to the original order" : "sort by color";
  const { props, popover } = usePopover(<p>{label}</p>, { size: "w-max" });

  return (
    <Chip
      hover={hover}
      color={artist.style.color}
      icon={<MicIcon className="size-5" />}
      trailing={
        <>
          <button
            {...props}
            ref={hapticTrigger}
            data-cuelume-toggle
            type="button"
            aria-pressed={anchored}
            aria-label={`Sort artists by color similarity to ${artist.artistName}`}
            onClick={onAnchor}
            className={cn(
              anchored ? "btn-inverse" : "btn",
              "size-control shrink-0 justify-center px-0",
            )}
          >
            <PaletteIcon className="size-5" aria-hidden="true" />
          </button>

          {popover}
        </>
      }
      {...(artist.itunesId
        ? musicLink(artistParams({ artistId: artist.itunesId, artistName: artist.artistName }))
        : // not matched to itunes yet, so jump to the top search result
          {
            ...linkOptions({ to: "/search", search: { q: artist.artistName, lucky: true } }),
            rel: "nofollow",
          })}
    >
      {artist.artistName}
    </Chip>
  );
}
