import { Link, type LinkProps } from "@tanstack/react-router";
import { cn } from "cn";
import type { ReactNode } from "react";
import type { HoverPlayAction } from "./play-button";

export function Chip({
  children,
  subtitle,
  artwork,
  trailing,
  note,
  color,
  icon,
  className,
  vt,
  hover,
  ...props
}: LinkProps & {
  children?: string;
  subtitle?: string;
  artwork?: string;
  trailing?: ReactNode;
  note?: string;
  color?: string;
  // tells genres and artists apart, tinted with `color`
  icon?: ReactNode;
  className?: string;
  // view transition names
  vt?: { img?: string; title?: string };
  // plays on hover or touch hold
  hover?: HoverPlayAction;
}) {
  return (
    <>
      <div
        {...hover?.props}
        className={cn("flex items-center truncate", subtitle ? "h-12" : "h-control")}
      >
        {artwork && (
          <img
            style={{ viewTransitionName: vt?.img }}
            className={cn("aspect-square", subtitle ? "size-12" : "size-control")}
            src={artwork}
            loading="lazy"
            decoding="async"
            alt=""
          />
        )}

        <Link
          {...props}
          draggable={false}
          className={cn("btn min-w-0 grow px-0", subtitle && "h-full", className)}
        >
          {icon && (
            <span className="-mr-1.5 ml-3 flex shrink-0" style={{ color }} aria-hidden="true">
              {icon}
            </span>
          )}

          {subtitle ? (
            <span className="flex min-w-0 flex-col px-3 leading-tight">
              <span style={{ viewTransitionName: vt?.title }} className="truncate">
                {children}
              </span>
              <span className="truncate text-sm opacity-60">{subtitle}</span>
            </span>
          ) : (
            <span style={{ viewTransitionName: vt?.title }} className="truncate px-3">
              {children}
            </span>
          )}

          {note && (
            <span className="-ml-1.5 shrink-0 pr-3 text-sm tabular-nums opacity-50">{note}</span>
          )}
        </Link>

        {trailing}
      </div>

      {hover?.popover}
    </>
  );
}
