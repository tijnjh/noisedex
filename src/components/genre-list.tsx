import { Chip } from "#components/chip";
import { Section } from "#components/section";
import { genreNameToSlug } from "#lib/api/platforms/everynoise-data";

export function GenreList({ title, names }: { title: string; names: string[] }) {
  if (!names.length) return;

  return (
    <Section title={title}>
      <div className="cool-grid">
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
