import { usePopover } from "#hooks/use-popover";
import { spotifyAppUri, type PlatformLink } from "#lib/platform-links";
import { cn } from "cn";
import type { MouseEvent } from "react";

export function PlatformLinks({
  links,
  iconOnly = false,
  className,
}: {
  links: PlatformLink[];
  iconOnly?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {links.map((link) =>
        iconOnly && link.icon ? (
          <IconLink key={link.href} link={link} icon={link.icon} />
        ) : (
          <a
            key={link.href}
            href={link.href}
            onClick={openInDesktopApp}
            className="btn"
            target="_blank"
            rel="noreferrer"
          >
            {link.icon && <img className="size-5" src={link.icon} alt="" />}
            {link.name}
          </a>
        ),
      )}
    </div>
  );
}

function IconLink({ link, icon }: { link: PlatformLink; icon: string }) {
  // usePopover's popover is desktop-only unless opened by touch
  // sized to the name rather than the usual card width
  const popoverProps = usePopover(<p>{link.name}</p>, { size: "w-max" });

  return (
    <a
      {...popoverProps}
      href={link.href}
      onClick={openInDesktopApp}
      aria-label={link.name}
      className="btn size-9 justify-center px-0"
      target="_blank"
      rel="noreferrer"
    >
      <img className="size-5" src={icon} alt="" />
    </a>
  );
}

// windows and mac can have the spotify app; ipads also report "Mac", so rule out touch
function hasDesktopApps() {
  return /Win|Mac/.test(navigator.platform) && navigator.maxTouchPoints === 0;
}

// tries the desktop app first, and opens the web player if the page never loses focus to it
function openInDesktopApp(event: MouseEvent<HTMLAnchorElement>) {
  const webHref = event.currentTarget.href;
  const appHref = spotifyAppUri(webHref);
  const plainClick =
    event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  if (!appHref || !plainClick || !hasDesktopApps()) return;

  event.preventDefault();

  let appOpened = false;
  const onBlur = () => (appOpened = true);
  window.addEventListener("blur", onBlur, { once: true });

  window.location.href = appHref;

  setTimeout(() => {
    window.removeEventListener("blur", onBlur);
    if (!appOpened) window.open(webHref, "_blank", "noreferrer");
  }, 1500);
}
