export const siteUrl = "https://noisedex.com";
export const siteName = "noisedex";

// set while rendering a page when itunes failed, so server.ts can answer 503 instead of 500
export const upstreamFailureHeader = "x-upstream-failure";

// set to "index" on artist pages that come from the artist index because itunes failed
export const musicSourceHeader = "x-music-source";
