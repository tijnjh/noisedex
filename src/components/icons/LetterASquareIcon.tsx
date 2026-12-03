import type { SVGProps } from "react";

export function LetterASquareIcon(props: SVGProps<SVGSVGElement>) {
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
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <path d="M9 17v-7a3 3 0 0 1 6 0v7" />
      <path d="M9 13H15" />
    </svg>
  );
}
