import { usePopover } from "#components/popover";
import { spotifyAppUri, type PlatformLink } from "#lib/platform-links";
import type { MouseEvent } from "react";

export function PlatformLinks({
  links,
  iconOnly = false,
}: {
  links: PlatformLink[];
  iconOnly?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      {links.map((link) =>
        iconOnly ? (
          <IconLink key={link.href} link={link} />
        ) : (
          <a
            key={link.href}
            href={link.href}
            onClick={openInDesktopApp}
            className="btn"
            target="_blank"
            rel="noreferrer"
          >
            <img className="size-5" src={link.icon} alt="" />
            {link.name}
          </a>
        ),
      )}
    </div>
  );
}

function IconLink({ link }: { link: PlatformLink }) {
  const { props, popover } = usePopover(<p>{link.name}</p>, { size: "w-max" });

  return (
    <a
      {...props}
      href={link.href}
      onClick={openInDesktopApp}
      aria-label={link.name}
      className="btn size-9 justify-center px-0"
      target="_blank"
      rel="noreferrer"
    >
      <img className="size-5" src={link.icon} alt="" />

      {popover}
    </a>
  );
}

// ipads also report "Mac", so rule out touch
function hasDesktopApps() {
  return /Win|Mac/.test(navigator.platform) && navigator.maxTouchPoints === 0;
}

// the page losing focus means the spotify app opened, otherwise fall back to the web player
function openInDesktopApp(event: MouseEvent<HTMLAnchorElement>) {
  const webHref = event.currentTarget.href;
  const appHref = spotifyAppUri(webHref);

  const plainClick =
    event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

  if (!appHref || !plainClick || !hasDesktopApps()) return;

  event.preventDefault();

  let appOpened = false;

  window.addEventListener("blur", () => (appOpened = true), { once: true });

  window.location.href = appHref;

  setTimeout(() => {
    if (!appOpened) window.open(webHref, "_blank", "noreferrer");
  }, 1500);
}
