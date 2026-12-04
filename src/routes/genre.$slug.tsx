import { MicIcon } from "#components/icons/MicIcon";
import { Chip } from "#components/chip";
import { GenreChip } from "#components/genre-chip";
import { ContentPane, Layout } from "#components/layout";
import { PlatformLinks } from "#components/platform-links";
import { PlayAction } from "#components/play-action";
import { useExampleTrackHover } from "#components/play-button";
import { StatusPage } from "#components/status-page";
import { WikipediaDescription } from "#components/wikipedia-description";
import * as $everynoise from "#lib/api/platforms/everynoise";
import type { Artist, Genre } from "#lib/api/platforms/everynoise-data";
import * as $wikipedia from "#lib/api/platforms/wikipedia";
import { siteName } from "#lib/constants";
import { pageHead } from "#lib/head";
import { artistParams, musicLink } from "#lib/music-links";
import type { PageAccent } from "#lib/page-accent";
import { genreLinks } from "#lib/platform-links";
import { previewPlayback } from "#lib/playback";
import { capitalizeWords } from "#lib/utils";
import { createFileRoute, linkOptions, notFound, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/genre/$slug")({
  loader: async ({ params }) => {
    if (!/^[a-z0-9]+$/.test(params.slug)) throw await genreNotFound(params.slug);

    const genre = await $everynoise.getGenreBySlug({ data: params.slug });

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
    }),
  component: RouteComponent,
  notFoundComponent: ({ data }) => <GenreNotFound suggestions={data as Genre[]} />,
});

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
      leading={
        <div className="flex flex-col gap-6 lg:mb-32">
          {/* one item with the play row: until the article loads, the server page holds an empty
              div in its place, and a gap next to it would close when it goes. so the gap shows
              only with an article */}
          <div className="flex flex-col has-[[data-wikipedia-article]]:gap-6">
            <div className="flex flex-wrap justify-between gap-3">
              <PlatformLinks links={genreLinks(genre.links)} />

              <PlayAction
                playback={
                  genre.preview && { track: previewPlayback(genre.preview), note: "example track" }
                }
              />
            </div>

            {/* no placeholder: most genres have no article (2 of 3 in a sample), and there it
                collapsed and pulled the related genres up */}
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
        </div>
      }
      trailing={
        <ContentPane label="Artists in this genre">
          <h2 className="section-divider">artists in this genre</h2>

          {!genre.artists.length && <p role="status">no artists found</p>}

          <div className="mb-32 grid grid-cols-responsive gap-3">
            {genre.artists.map((artist) => (
              <ArtistChip key={artist.spotifyId} artist={artist} />
            ))}
          </div>
        </ContentPane>
      }
    />
  );
}

function ArtistChip({ artist }: { artist: Artist }) {
  const hover = useExampleTrackHover(artist.preview);

  return (
    <Chip
      hover={hover}
      color={artist.style.color}
      icon={<MicIcon className="size-5" />}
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
