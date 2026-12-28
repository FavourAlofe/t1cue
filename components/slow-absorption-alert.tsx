"use client";

import { useState } from "react";
import { useApp } from "@/components/providers";
import { isSlowAbsorption } from "@/lib/macros";
import type { Macros } from "@/lib/types";

export function SlowAbsorptionAlert({
  macros,
  mealName,
}: {
  macros: Pick<Macros, "fatG" | "proteinG">;
  mealName?: string;
}) {
  const { startTimer } = useApp();
  const [startedHours, setStartedHours] = useState<number | null>(null);

  if (!isSlowAbsorption(macros)) return null;

  const start = (hours: number) => {
    startTimer({
      kind: "digestion",
      label: `${hours}h digestion check-in${mealName ? `: ${mealName}` : ""}`,
      durationMs: hours * 60 * 60 * 1000,
    });
    setStartedHours(hours);
  };

  return (
    <div className="rounded-2xl border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-50">
      <p className="font-semibold">Slow-Absorption Meal Alert</p>
      <p className="mt-1 leading-6">
        This meal is high in fat or protein. Digestion may take 3–5 hours. This
        is an educational timing note, not a dosing recommendation.
      </p>
      {startedHours === null ? (
        <div className="mt-3 flex gap-2">
          {[2, 3].map((hours) => (
            <button
              key={hours}
              type="button"
              onClick={() => start(hours)}
              className="rounded-xl bg-amber-900 px-3 py-2 text-xs font-semibold text-amber-50 dark:bg-amber-200 dark:text-amber-950"
            >
              {hours}h check-in
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-2 font-semibold">
          {startedHours}h check-in started. See it on the Timer page.
        </p>
      )}
    </div>
  );
}
