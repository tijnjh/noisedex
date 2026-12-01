export function capitalizeWords(text: string) {
  return text.replace(/(?<![\p{L}\p{N}'])\p{L}/gu, (letter) => letter.toUpperCase());
}

export function formatMillis(millis: number): string {
  const totalSeconds = Math.trunc(millis / 1000);
  const minutes = Math.trunc(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function isoDuration(millis: number) {
  return Number.isFinite(millis) ? `PT${Math.round(millis / 1000)}S` : undefined;
}

export const words = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
