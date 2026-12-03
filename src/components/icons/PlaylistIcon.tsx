import type { SVGProps } from "react";

export function PlaylistIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="24"
      height="24"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M3 4H16" />
      <path d="M3 9H16" />
      <path d="M3 14H10" />
      <path d="M15.5 14.88L18.52 16.64A1 1 0 0 1 18.52 18.36L15.5 20.12A1 1 0 0 1 14 19.26V15.74A1 1 0 0 1 15.5 14.88Z" />
    </svg>
  );
}
