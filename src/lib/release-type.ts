import { releaseSuffix } from "./api/platforms/itunes-data";

type ReleaseType = "LP" | "EP" | "Single";

const typeLabels: Record<ReleaseType, string> = { LP: "album", EP: "EP", Single: "single" };

function getReleaseType(collectionName: string): ReleaseType {
  const suffix = collectionName.match(releaseSuffix)?.[1].toLowerCase();

  if (suffix === "single") return "Single";
  if (suffix === "ep") return "EP";
  return "LP";
}

export function isSingleRelease(collectionName: string, trackCount: number) {
  return getReleaseType(collectionName) === "Single" && trackCount === 1;
}

// "album · 12 tracks"
export function releaseSubtitle(release: { collectionName: string; trackCount: number }) {
  const type = typeLabels[getReleaseType(release.collectionName)];

  return `${type} · ${release.trackCount} ${release.trackCount === 1 ? "track" : "tracks"}`;
}

type ReleaseFilter = "All" | "LPs" | "EPs" | "Singles";

// the discography filters on artist pages, with the release type each one keeps
const filters: Record<ReleaseFilter, { label: string; type?: ReleaseType }> = {
  All: { label: "all" },
  LPs: { label: "LPs", type: "LP" },
  EPs: { label: "EPs", type: "EP" },
  Singles: { label: "singles", type: "Single" },
};

export const releaseFilters = Object.keys(filters) as ReleaseFilter[];

export const releaseFilterLabel = (filter: ReleaseFilter) => filters[filter].label;

export function matchesReleaseFilter(collectionName: string, filter: ReleaseFilter) {
  const { type } = filters[filter];

  return !type || getReleaseType(collectionName) === type;
}
