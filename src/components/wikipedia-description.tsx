import { ChevronDownIcon } from "#components/icons/ChevronDownIcon";
import { AsyncContent } from "#components/async-content";
import { GenreList } from "#components/genre-list";
import type { WikipediaSummary } from "#lib/api/platforms/wikipedia";
import { cn } from "cn";
import { hapticTrigger } from "ios-haptics";
import { TextMorph } from "torph/react";
import { type CSSProperties, useEffect, useId, useRef, useState } from "react";

const sampleArticle: WikipediaSummary = {
  title: "Wikipedia description",
  extract:
    "Music brings together a wide range of sounds, influences, and traditions. Artists develop their own distinctive styles through recordings and performances. Their work connects musical ideas across generations and reaches listeners around the world. Each release explores new themes and builds on the music that came before it. These influences shape the sound and its place in music history.",
  url: "https://en.wikipedia.org/",
};

export function WikipediaDescription({
  summary,
  genres,
  hideImage = false,
}: {
  summary: Promise<WikipediaSummary | null>;
  genres?: Promise<string[]>;
  hideImage?: boolean;
}) {
  return (
    <>
      <AsyncContent promise={summary} sample={sampleArticle} label="Loading Wikipedia description">
        {(article) =>
          article && (
            <Article
              key={article.url}
              article={hideImage ? { ...article, image: undefined } : article}
            />
          )
        }
      </AsyncContent>

      {genres && (
        <AsyncContent
          promise={genres}
          sample={["alternative rock", "indie rock"]}
          label="Loading Wikipedia genres"
        >
          {(names) => <GenreList title="genres from wikipedia" names={names} />}
        </AsyncContent>
      )}
    </>
  );
}

function Article({ article }: { article: WikipediaSummary }) {
  const [open, setOpen] = useState(false);
  const textId = useId();
  // the ellipsis only comes back once collapsing finishes, so the text doesn't cut off mid animation
  const [clamped, setClamped] = useState(true);
  const [heights, setHeights] = useState<{ narrow: number; full: number; line: number }>();
  const narrowRef = useRef<HTMLParagraphElement>(null);
  const fullRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const narrow = narrowRef.current;
    const full = fullRef.current;
    if (!narrow || !full) return;

    const observer = new ResizeObserver(() => {
      const style = getComputedStyle(narrow);
      const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5;
      setHeights({
        narrow: narrow.clientHeight,
        full: full.clientHeight,
        line,
      });
    });

    observer.observe(narrow);
    observer.observe(full);
    return () => observer.disconnect();
  }, [article.extract]);

  const overflows = !heights || heights.narrow > heights.line * 4 + 1;

  const toggle = () => {
    if (!open) setClamped(false);
    setOpen(!open);
  };

  return (
    <div>
      <div
        data-wikipedia-article
        data-open={open || undefined}
        data-has-image={article.image ? "" : undefined}
        style={
          {
            "--ratio": article.image ? article.image.width / article.image.height : 1,
            "--narrow-height": heights && `${heights.narrow}px`,
            "--full-height": heights && `${heights.full}px`,
          } as CSSProperties
        }
      >
        {article.image && (
          <img
            src={article.image.src}
            width={article.image.width}
            height={article.image.height}
            alt={article.title}
            loading="lazy"
            decoding="async"
            className="rounded-lg"
          />
        )}

        <div
          data-text
          id={textId}
          onTransitionEnd={(event) => {
            if (event.target === event.currentTarget && event.propertyName === "height" && !open)
              setClamped(true);
          }}
        >
          <p className={cn("whitespace-pre-line", clamped && "line-clamp-4")}>{article.extract}</p>
        </div>

        {/* invisible copies that measure the text at its collapsed and expanded widths */}
        <div aria-hidden className="pointer-events-none invisible absolute inset-0 overflow-hidden">
          <div data-measure="narrow" className="absolute inset-x-0 top-0">
            <p ref={narrowRef} className="whitespace-pre-line">
              {article.extract}
            </p>
          </div>
          <p
            ref={fullRef}
            data-measure="full"
            className="absolute inset-x-0 top-0 whitespace-pre-line"
          >
            {article.extract}
          </p>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 max-md:flex-row-reverse max-md:[&>a]:mr-auto">
        {(overflows || open) && (
          <button
            ref={hapticTrigger}
            data-cuelume-toggle
            type="button"
            className="btn"
            aria-expanded={open}
            aria-controls={textId}
            onClick={toggle}
          >
            <ChevronDownIcon
              className={cn(
                "size-5 shrink-0 transition-transform duration-200 ease-out",
                open && "rotate-180",
              )}
              aria-hidden="true"
            />
            <TextMorph duration={250} ease="cubic-bezier(0.23, 1, 0.32, 1)">
              {open ? "show less" : "show more"}
            </TextMorph>
          </button>
        )}
        <a
          href={article.url}
          target="_blank"
          rel="noreferrer"
          className="w-fit underline opacity-80 hover:opacity-100"
        >
          read more on wikipedia
        </a>
      </div>
    </div>
  );
}
