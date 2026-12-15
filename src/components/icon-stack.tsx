import { cn } from "cn";
import type { ReactNode } from "react";

// a hidden layer also pauses its animations: else the spinner of each idle play button turns out
// of sight and restyles the page on each frame

// stacks icons in the same cell and crossfades to the active one, so a swap never shifts layout
export function IconStack({
  icons,
  active,
  className,
}: {
  icons: ReactNode[];
  active: number;
  className?: string;
}) {
  return (
    <span className={cn("grid shrink-0 place-items-center", className)} aria-hidden="true">
      {icons.map((icon, index) => (
        <span
          key={index}
          className={cn(
            "col-start-1 row-start-1 flex transition-[opacity,scale,filter] duration-200 ease-out motion-reduce:transition-opacity",
            index !== active && "scale-50 opacity-0 blur-[2px] **:[animation-play-state:paused]",
          )}
        >
          {icon}
        </span>
      ))}
    </span>
  );
}
