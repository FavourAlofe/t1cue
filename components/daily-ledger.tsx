"use client";

import { LEDGER_FIELDS, mealsForDay, sumMacros } from "@/lib/macros";
import type { DailyTargets, MealLog } from "@/lib/types";

export function DailyLedger({
  meals,
  targets,
  now,
}: {
  meals: MealLog[];
  targets: DailyTargets;
  now: number;
}) {
  const totals = sumMacros(now ? mealsForDay(meals, now) : []);

  return (
    <section className="rounded-3xl border border-line bg-surface p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Daily Macro Ledger</h2>
        <p className="text-xs text-muted">Today on this device</p>
      </div>
      <div className="space-y-3">
        {LEDGER_FIELDS.map((field) => {
          const used = totals[field.key];
          const target = targets[field.key] || 0;
          const pct = target > 0 ? Math.min(100, (used / target) * 100) : 0;
          return (
            <div key={field.key}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{field.label}</span>
                <span className="text-muted">
                  {used}
                  {field.unit} / {target}
                  {field.unit}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-accent-soft">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
