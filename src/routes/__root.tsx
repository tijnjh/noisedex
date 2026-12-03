import { InteractionSounds } from "#components/interaction-sounds";
import { AccentHead } from "#components/accent-head";
import { NowPlayingAudio } from "#components/now-playing-audio";
import { NavigationSpinner } from "#components/navigation-spinner";
import { usePageAccent } from "#hooks/use-page-accent";
import { siteName } from "#lib/constants";
import styleCss from "../style.css?url";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { Provider } from "jotai";
import { domAnimation, LazyMotion } from "motion/react";
import type { CSSProperties } from "react";
import { SkulletProvider } from "skullet/react";

export const Route = createRootRoute({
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

            <LazyMotion features={domAnimation} strict>
              <SkulletProvider mode="system">
                <Outlet />
              </SkulletProvider>
            </LazyMotion>

            <NowPlayingAudio />
            <InteractionSounds />
          </div>

          <Scripts />
        </body>
      </html>
    </Provider>
  );
}
