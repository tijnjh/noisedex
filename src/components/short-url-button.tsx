import { IconSwap } from "#components/icon-swap";
import { CheckIcon } from "#components/icons/CheckIcon";
import { Link2Icon } from "#components/icons/Link2Icon";
import { encodeItunesId } from "#lib/api/platforms/itunes-data";
import { hapticTrigger } from "ios-haptics";
import { useState } from "react";
import { TextMorph } from "torph/react";

export function ShortUrlButton({ id, path }: { id: number; path: string }) {
  const [copied, setCopied] = useState(false);

  const shortPath = `/${encodeItunesId(id)}`;
  if (shortPath === path) return;

  async function copy() {
    await navigator.clipboard.writeText(`${location.origin}${shortPath}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button ref={hapticTrigger} type="button" onClick={copy} className="btn shrink-0 self-start">
      <IconSwap
        swapped={copied}
        from={<Link2Icon className="size-5" />}
        to={<CheckIcon className="size-5" />}
      />
      <TextMorph duration={250} ease="cubic-bezier(0.23, 1, 0.32, 1)">
        {copied ? "copied" : "copy short url"}
      </TextMorph>
    </button>
  );
}
