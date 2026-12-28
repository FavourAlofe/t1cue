"use client";

import { isSlowAbsorption } from "@/lib/macros";
import type { Macros } from "@/lib/types";

export function SlowAbsorptionAlert({
  macros,
  onStart,
}: {
  macros: Pick<Macros, "fatG" | "proteinG">;
  onStart: (hours: 2 | 3) => void;
}) {
  if (!isSlowAbsorption(macros)) return null;

  return (
    <div className="rounded-2xl border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-50">
      <p className="font-semibold">Slow-Absorption Meal Alert</p>
      <p className="mt-1 leading-6">
        This meal is high in fat or protein. Digestion may take 3–5 hours. This
        is an educational timing note, not a dosing recommendation.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => onStart(2)}
          className="rounded-xl bg-amber-900 px-3 py-2 text-xs font-semibold text-amber-50 dark:bg-amber-200 dark:text-amber-950"
        >
          2h check-in
        </button>
        <button
          type="button"
          onClick={() => onStart(3)}
          className="rounded-xl bg-amber-900 px-3 py-2 text-xs font-semibold text-amber-50 dark:bg-amber-200 dark:text-amber-950"
        >
          3h check-in
        </button>
      </div>
    </div>
  );
}
