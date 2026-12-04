import { dataModes, getDataMode, type DataMode } from "#lib/dev/data-mode";
import { savedKey } from "#lib/dev/worst-case";

const labels: Record<DataMode, string> = {
  demo: "Demo data",
  worst: "Worst case",
  empty: "Empty",
  one: "One",
  huge: "1,000 rows",
};

// dev only: switches every api result between the real data and the worst cases in
// #lib/dev/worst-case. plain chrome, it isnt part of the design
export function DataToggle() {
  const current = getDataMode();

  return (
    <div
      role="radiogroup"
      aria-label="Data"
      className="fixed inset-x-2 bottom-3 z-2147483647 mx-auto flex w-fit gap-0.5 overflow-x-auto rounded-full bg-neutral-200 p-0.5 font-[system-ui,sans-serif] text-xs whitespace-nowrap text-neutral-900 shadow-md max-md:bottom-32"
    >
      {dataModes.map((mode) => (
        <button
          key={mode}
          type="button"
          role="radio"
          aria-checked={mode === current}
          onClick={() => switchTo(mode)}
          className="cursor-pointer rounded-full px-2 py-1 aria-checked:bg-white aria-checked:shadow-sm"
        >
          {labels[mode]}
        </button>
      ))}
    </div>
  );
}

// a fresh page load, so every loader and cache picks up the new mode. the saved list of the mode
// starts over from its seed
function switchTo(mode: DataMode) {
  const url = new URL(location.href);

  if (mode === "demo") url.searchParams.delete("data");
  else url.searchParams.set("data", mode);

  try {
    localStorage.removeItem(savedKey(mode));
  } catch {}

  location.assign(url);
}
