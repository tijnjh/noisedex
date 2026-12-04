import { Await } from "@tanstack/react-router";
import { type ReactNode, Suspense } from "react";
import { SkeletonSuspense } from "skullet/react";

export function AsyncContent<T>({
  promise,
  sample,
  label,
  children,
}: {
  promise: Promise<T>;
  // the data the skeleton is drawn from. without it nothing shows until the data loads: skullet
  // draws a generic skeleton even for an empty one, and that collapses when there is no data
  sample?: T;
  label: string;
  children: (data: T) => ReactNode;
}) {
  if (sample === undefined) {
    return (
      <Suspense fallback={null}>
        <Await promise={promise}>{children}</Await>
      </Suspense>
    );
  }

  return (
    <SkeletonSuspense label={label} skeleton={children(sample)}>
      <Await promise={promise}>{children}</Await>
    </SkeletonSuspense>
  );
}
