import { genreNameToSlug, type Genre } from "#lib/api/platforms/everynoise-data";
import { Chip } from "./chip";
import { useExampleTrackHover } from "./play-button";

export function GenreChip({ genre }: { genre: Genre }) {
  const hover = useExampleTrackHover(genre.preview);

  return (
    <Chip
      hover={hover}
      color={genre.style.color}
      className="capitalize"
      to="/genre/$slug"
      params={{ slug: genreNameToSlug(genre.genreName) }}
    >
      {genre.genreName}
    </Chip>
  );
}
