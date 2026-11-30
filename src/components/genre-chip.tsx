import { genreNameToSlug, type Genre } from "#lib/api/platforms/everynoise-data";
import { previewPlayback } from "#lib/playback";
import { Chip } from "./chip";
import { TrackCard, useHoverPlayAction } from "./play-button";

export function GenreChip({ genre }: { genre: Genre }) {
  const track = previewPlayback(genre.preview);
  const hover = useHoverPlayAction(() => track, <TrackCard track={track} />);

  return (
    <>
      <Chip
        containerProps={hover.props}
        color={genre.style.color}
        className="capitalize"
        to="/genre/$slug"
        params={{ slug: genreNameToSlug(genre.genreName) }}
      >
        {genre.genreName}
      </Chip>

      {hover.popover}
    </>
  );
}
