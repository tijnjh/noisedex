export const siteUrl = "https://noisedex.com";
export const siteName = "noisedex";

// set while rendering a page when itunes failed, so server.ts can answer 503 instead of 500
export const upstreamFailureHeader = "x-upstream-failure";

// set when itunes failed: "index" for an artist from the artist index, "store" for an album or track
// from the saved data of its artist
export const musicSourceHeader = "x-music-source";
