import { InteractionSounds } from "#components/interaction-sounds";
import { AccentHead } from "#components/accent-head";
import { DataToggle } from "#components/dev/data-toggle";
import { NowPlayingAudio } from "#components/now-playing-audio";
import { NavigationSpinner } from "#components/navigation-spinner";
import { usePageAccent } from "#hooks/use-page-accent";
import { siteName } from "#lib/constants";
import { keepDataMode } from "#lib/dev/data-mode";
import styleCss from "../style.css?url";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { Provider } from "jotai";
import { domAnimation, LazyMotion, MotionConfig, type Transition } from "motion/react";
import type { CSSProperties } from "react";
import { SkulletProvider } from "skullet/react";

export const Route = createRootRoute({
  // dev only: links and redirects keep the worst-case data mode, see #lib/dev/data-mode
  search: { middlewares: import.meta.env.DEV ? [keepDataMode] : [] },

  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      { title: `${siteName} • Explore music genres and albums` },
      {
        name: "description",
        content: `Explore music genres, discover artists, and browse their albums and tracks on ${siteName}.`,
      },
      { property: "og:site_name", content: siteName },
    ],
    links: [
      { href: styleCss, rel: "stylesheet" },
      { href: "/fonts/monolisa-webfont/monolisa.css", rel: "stylesheet" },
      // fetched straight away instead of after the stylesheet, so text doesn't swap in late
      {
        href: "/fonts/monolisa-webfont/woff2/0-MonoLisaText-normal.woff2",
        rel: "preload",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
  }),

  component: RootComponent,
});

// the strong ease-out of the app (--ease-out in style.css)
const motionDefault: Transition = { duration: 0.2, ease: [0.23, 1, 0.32, 1] };

function RootComponent() {
  const { color, background, middle } = usePageAccent();

  return (
    <Provider>
      <html lang="en" className="antialiased pointer-coarse:overscroll-none">
        <head>
          <HeadContent />
          <AccentHead />
        </head>

        <body
          className="relative isolate touch-manipulation text-black scheme-light-dark dark:text-white"
          style={{ "--page-background": background } as CSSProperties}
        >
          <div
            data-app-shell
            className="relative grid h-dvh grid-cols-1 overflow-hidden max-md:grid-rows-[minmax(0,1fr)_auto]"
          >
            <NavigationSpinner />
            <div
              data-top-gradient
              aria-hidden="true"
              style={{ "--theme-color": color, "--theme-middle": middle } as CSSProperties}
            />
            <div
              key={color ?? "default"}
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-0 -top-1.75 z-100000000 hidden h-3 bg-(--theme-color,#e4e4e7) dark:bg-(--theme-color,#27272a) max-md:pointer-coarse:block"
              style={{ "--theme-color": color } as CSSProperties}
            />

            {/* without a transition of its own, motion used 300ms on a weak curve; and with
                reduced motion on, sizes and transforms now change at once */}
            <MotionConfig reducedMotion="user" transition={motionDefault}>
              <LazyMotion features={domAnimation} strict>
                <SkulletProvider mode="system">
                  <Outlet />
                </SkulletProvider>
              </LazyMotion>
            </MotionConfig>

            <NowPlayingAudio />
            <InteractionSounds />
          </div>

          {import.meta.env.DEV && <DataToggle />}

          <Scripts />
        </body>
      </html>
    </Provider>
  );
}
