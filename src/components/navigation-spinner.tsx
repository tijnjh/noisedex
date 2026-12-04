import { Spinner } from "./spinner";
import { useRouterState } from "@tanstack/react-router";
import { cn } from "cn";

// the transition delay keeps it hidden for navigations that finish within half a second. it comes
// in at its own pace but leaves at once, because then the page is there. reduced motion keeps
// the fade and drops the slide
export function NavigationSpinner() {
  const isNavigating = useRouterState({
    select: (state) => state.status === "pending",
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-99999999 h-80 w-full select-none"
    >
      {/* a gradient with the falloff of the old blurred ellipse: a 64px blur this wide is slow to
          paint, most of all in safari */}
      <div
        className={cn(
          "absolute -inset-x-1/4 top-0 h-144 bg-[radial-gradient(closest-side,rgb(0_0_0/0.25),rgb(0_0_0/0.21)_33%,rgb(0_0_0/0.125)_56%,rgb(0_0_0/0.04)_78%,transparent)] transition-[translate,opacity] ease-out motion-reduce:-translate-y-1/2",
          isNavigating
            ? "-translate-y-1/2 opacity-100 delay-500 duration-300"
            : "-translate-y-full opacity-0 duration-150",
        )}
      />
      <div
        className={cn(
          "absolute top-6 left-1/2 -translate-x-1/2 transition-[translate,opacity] ease-out motion-reduce:translate-y-0",
          isNavigating
            ? "translate-y-0 opacity-100 delay-500 duration-300"
            : "-translate-y-6 opacity-0 duration-150",
        )}
      >
        {isNavigating && <Spinner />}
      </div>
    </div>
  );
}
