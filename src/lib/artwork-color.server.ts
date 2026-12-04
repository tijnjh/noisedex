import { cached } from "./cache.server";
import { Vibrant } from "node-vibrant/node";

// color tints the backdrop effects and surfaces, background tints the page behind them,
// and the top gradient runs from color through middle into background
export const extractArtworkColors = cached(async (url: string) => {
  const source = new URL(url);
  if (source.protocol !== "https:" || !source.hostname.endsWith(".mzstatic.com")) {
    throw new Error("Not an itunes artwork url");
  }

  const response = await fetch(source, { signal: AbortSignal.timeout(3000), redirect: "manual" });
  if (!response.ok) throw new Error("Artwork unavailable");

  const image = Buffer.from(await response.arrayBuffer());
  const palette = await Vibrant.from(image).getPalette();

  const color = palette.Vibrant?.hex ?? palette.Muted?.hex;
  // the page text is black, so the background must be light. vibrant fills in a missing LightMuted
  // swatch with a dark one (it sets the lightness to the muted saturation, 0.3), so check the
  // lightness, and fall back to a pale tint of the accent
  const light = [palette.LightMuted, palette.LightVibrant].find(
    (swatch) => swatch && swatch.hsl[2] >= 0.55,
  );
  const background = light?.hex ?? tint(color);
  // the first other swatch, so the gradient doesn't just repeat one of its ends
  const middle = [palette.LightVibrant, palette.Muted, palette.DarkVibrant]
    .map((swatch) => swatch?.hex)
    .find((hex) => hex && hex !== color && hex !== background);

  return { color: toP3(color), middle: toP3(middle), background: toP3(background) };
});

// the color mixed 70% with white
function tint(hex?: string) {
  if (!hex) return;

  const channels = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(channel + (255 - channel) * 0.7);
  });

  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

// reuses the srgb channels as display-p3 ones, so the color keeps its character but gets more vivid
function toP3(hex?: string) {
  if (!hex) return;

  const channels = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3));

  return `color(display-p3 ${channels.join(" ")})`;
}
