import fc from "fast-check";

export const itunesId = fc.integer({ min: 1, max: 2 ** 48 - 1 });

// any text: accents, emoji, other scripts
export const anyName = fc.string({ unit: "grapheme", minLength: 1 });

// no commas, no " & " and no padding
export const creditName = fc
  .string({
    unit: fc.constantFrom(..."abcdefxyzABÉé&$.'-() 0123456789".split("")),
    minLength: 1,
    maxLength: 12,
  })
  .map((name) => name.trim())
  .filter((name) => name.length > 0 && !name.includes(",") && !/\s&\s/.test(name));

// itunes format: "A, B & C"
export const joinCredit = (names: string[]) =>
  names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} & ${names.at(-1)}`;

export const hexColor = fc
  .tuple(fc.nat(255), fc.nat(255), fc.nat(255))
  .map((rgb) => `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`);

// like 2020-01-31T08:00:00Z
export const releaseDate = fc
  .date({ min: new Date("1900-01-01"), max: new Date("2099-12-31"), noInvalidDate: true })
  .map((date) => date.toISOString().replace(/\.\d{3}Z$/, "Z"));
