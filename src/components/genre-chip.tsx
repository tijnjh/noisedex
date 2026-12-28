import { genreNameToSlug, type Genre } from "#lib/api/platforms/everynoise-data";
import { Chip } from "./chip";
import { MusicIcon } from "./icons/MusicIcon";
import { LocalizedGenres } from "./localized-genres";
import { useExampleTrackHover } from "./play-button";

export function GenreChip({ genre }: { genre: Genre }) {
  const hover = useExampleTrackHover(genre.preview);

  return (
    <Chip
      hover={hover}
      color={genre.style.color}
      icon={<MusicIcon className="size-5" />}
      className="capitalize"
      to="/genre/$slug"
      params={{ slug: genreNameToSlug(genre.genreName) }}
      trailing={
        genre.localizedCount && (
          <LocalizedGenres genreName={genre.genreName} count={genre.localizedCount} />
        )
      }
    >
      {genre.genreName}
    </Chip>
  );
}
