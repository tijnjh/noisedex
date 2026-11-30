import { genreNameToSlug, type Genre } from "#lib/api/platforms/everynoise-data";
import { previewPlayback } from "#lib/playback";
import { Chip } from "./chip";
import { TrackCard, useHoverPlayAction } from "./play-button";

export function GenreChip({ genre }: { genre: Genre }) {
  const track = previewPlayback(genre.preview);
  const hoverProps = useHoverPlayAction(() => track, <TrackCard track={track} />);
  const slug = genreNameToSlug(genre.genreName);

  return (
    <Chip
      containerProps={hoverProps}
      color={genre.style.color}
      className="capitalize"
      to="/genre/$slug"
      params={{ slug }}
      vt={{ title: `genre-${slug}` }}
    >
      {genre.genreName}
    </Chip>
  );
}
