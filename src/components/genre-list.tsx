import { Chip } from "#components/chip";
import { GenreChip } from "#components/genre-chip";
import { Section } from "#components/section";
import { genreNameToSlug, type Genre } from "#lib/api/platforms/everynoise-data";

// everynoise genres come first, because they have a color and an example track
export function GenreList({
  title,
  genres = [],
  names,
}: {
  title: string;
  genres?: Genre[];
  names: string[];
}) {
  if (!genres.length && !names.length) return;

  return (
    <Section title={title}>
      <div className="cool-grid">
        {genres.map((genre) => (
          <GenreChip key={genre.genreName} genre={genre} />
        ))}
        {names.map((name) => (
          <Chip
            key={name}
            className="capitalize"
            to="/genre/$slug"
            params={{ slug: genreNameToSlug(name) }}
          >
            {name}
          </Chip>
        ))}
      </div>
    </Section>
  );
}
