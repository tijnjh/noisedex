import { CompassIcon } from "#components/icons/CompassIcon";
import { RotateCwIcon } from "#components/icons/RotateCwIcon";
import { Layout } from "#components/layout";
import { Spinner } from "#components/spinner";
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function StatusPage({
  code,
  title,
  children,
  actions,
  extra,
}: {
  code: string;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <Layout>
      <div className="grid h-full place-items-center overflow-y-auto p-3">
        <div className="flex w-full max-w-md flex-col items-start gap-3">
          <span aria-hidden="true" className="enter text-7xl opacity-20 [--i:0] md:text-8xl">
            {code}
          </span>

          <h1 className="enter text-4xl text-balance [--i:1] md:text-5xl">{title}</h1>

          <div className="flex enter flex-col gap-3 text-pretty opacity-75 [--i:2]">{children}</div>

          {extra && <div className="w-full enter [--i:3]">{extra}</div>}

          <div className="mt-3 flex enter flex-wrap gap-3 [--i:3]">
            {actions}
            <Link to="/" className={actions ? "btn" : "btn-inverse"}>
              <CompassIcon className="size-5 shrink-0" aria-hidden="true" />
              browse genres
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}

// server rendered stand-in while a route loader runs in the browser
export function LoadingPage({ label }: { label: string }) {
  return (
    <Layout>
      <div role="status" aria-label={label} className="grid h-full place-items-center">
        <Spinner />
      </div>
    </Layout>
  );
}

export function NotFoundPage() {
  return (
    <StatusPage code="404" title="page not found">
      <p>there's no genre, artist, album or track at this address. try searching for it instead.</p>
    </StatusPage>
  );
}

export function ErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <StatusPage
      code="err"
      title="something went wrong"
      actions={
        <button
          data-cuelume-tap
          type="button"
          className="btn-inverse"
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          <RotateCwIcon className="size-5 shrink-0" aria-hidden="true" />
          try again
        </button>
      }
    >
      <p>this page failed to load. it's usually temporary, so try again in a moment.</p>
      <p role="alert" className="font-mono text-sm wrap-anywhere">
        {error instanceof Error ? error.message : String(error)}
      </p>
    </StatusPage>
  );
}
