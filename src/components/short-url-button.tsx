import { IconSwap } from "#components/icon-swap";
import { CheckIcon } from "#components/icons/CheckIcon";
import { Link2Icon } from "#components/icons/Link2Icon";
import { usePopover } from "#components/popover";
import { encodeItunesId } from "#lib/api/platforms/itunes-data";
import { hapticTrigger } from "ios-haptics";
import { useState } from "react";

export function ShortUrlButton({ id, path }: { id: number; path: string }) {
  const [copied, setCopied] = useState(false);
  const label = copied ? "copied" : "copy short url";
  const { props, popover } = usePopover(<p>{label}</p>, { size: "w-max" });

  const shortPath = `/${encodeItunesId(id)}`;
  if (shortPath === path) return;

  async function copy() {
    await navigator.clipboard.writeText(`${location.origin}${shortPath}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <button
        {...props}
        ref={hapticTrigger}
        type="button"
        onClick={copy}
        aria-label={copied ? "Short url copied" : "Copy short url"}
        className="btn size-9 shrink-0 justify-center self-start px-0"
      >
        <IconSwap
          swapped={copied}
          from={<Link2Icon className="size-5" />}
          to={<CheckIcon className="size-5" />}
        />
      </button>

      {popover}
    </>
  );
}
