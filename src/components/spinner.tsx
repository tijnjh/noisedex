import { Loader2Icon } from "#components/icons/Loader2Icon";
import { cn } from "cn";

// one loader for every loading state: navigation, pages and previews. it turns faster than the
// 1s of animate-spin, because a fast spinner makes the same wait feel shorter
export function Spinner({ className = "size-9 text-zinc-600-400" }: { className?: string }) {
  return (
    <Loader2Icon
      className={cn("shrink-0 animate-spin", className)}
      style={{ animationDuration: "750ms" }}
      aria-hidden="true"
    />
  );
}
