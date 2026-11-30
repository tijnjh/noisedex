import { cn } from "cn";

export function BookmarkIcon({
  filled = false,
  className,
}: {
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      // fill-opacity fades where switching fill between none and currentColor couldn't
      fill="currentColor"
      fillOpacity={filled ? 1 : 0}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4 shrink-0 transition-[fill-opacity] duration-150 ease-out", className)}
      aria-hidden="true"
    >
      <path d="M19 21 12 16 5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}
