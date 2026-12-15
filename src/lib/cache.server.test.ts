import { cached } from "#lib/cache.server";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";

// args go through the json cache key
const jsonArgs = fc.array(
  fc.jsonValue().map((value) => JSON.parse(JSON.stringify(value))),
  { maxLength: 3 },
);

test("a cached loader gets the arguments it was called with", async () => {
  await fc.assert(
    fc.asyncProperty(jsonArgs, async (args) => {
      const load = cached(async (...received: unknown[]) => received);
      expect(await load(...args)).toEqual(args);
    }),
  );
});

test("the same arguments load once, also when asked at the same time", async () => {
  await fc.assert(
    fc.asyncProperty(jsonArgs, fc.integer({ min: 1, max: 5 }), async (args, times) => {
      let loads = 0;
      const load = cached(async (..._args: unknown[]) => ++loads);

      await Promise.all(Array.from({ length: times }, () => load(...args)));
      await load(...args);

      expect(loads).toBe(1);
    }),
  );
});

test("a failed first load rejects, and the next call tries again", async () => {
  let calls = 0;
  const load = cached(async () => {
    if (++calls === 1) throw new Error("down");
    return "up";
  });

  await expect(load()).rejects.toThrow("down");
  expect(await load()).toBe("up");
});

test("undefined and null values are cached like any other", async () => {
  for (const value of [undefined, null, 0, ""]) {
    let loads = 0;
    const load = cached(async () => (loads++, value));

    expect(await load()).toBe(value);
    expect(await load()).toBe(value);
    expect(loads).toBe(1);
  }
});
