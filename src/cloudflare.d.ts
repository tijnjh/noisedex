declare module "cloudflare:workers" {
  interface Statement {
    bind(...values: unknown[]): Statement;
    first<T>(): Promise<T | null>;
    run(): Promise<unknown>;
  }

  export const env: {
    ASSETS: { fetch(url: string): Promise<Response> };
    // previews have no database
    DB?: { prepare(query: string): Statement };
  };

  export function waitUntil(promise: Promise<unknown>): void;
}
