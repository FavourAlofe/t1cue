"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/components/providers";
import { formatWhen } from "@/lib/format";
import { smoothWaitInsights } from "@/lib/insights";
import type { OutcomeTag } from "@/lib/types";

const OUTCOMES: OutcomeTag[] = ["Smooth", "Spiked", "Dropped Early"];

export default function JournalPage() {
  const { meals, updateMeal, deleteMeal } = useApp();
  const insights = useMemo(() => smoothWaitInsights(meals), [meals]);
  const [openId, setOpenId] = useState<string | null>(meals[0]?.id ?? null);

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-line bg-surface p-4">
        <h2 className="text-base font-semibold">Insights</h2>
        {insights.length === 0 ? (
          <p className="mt-2 text-sm leading-6 text-muted">
            Log a wait time and a Smooth outcome to see average wait windows by
            meal category.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {insights.map((item) => (
              <li key={item.category} className="rounded-2xl bg-accent-soft px-3 py-2">
                {item.category}: {item.averageWaitMinutes} min avg on Smooth logs
                <span className="text-muted"> · {item.sampleSize}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {meals.length === 0 ? (
        <p className="rounded-3xl border border-line bg-surface p-4 text-sm text-muted">
          Saved meals will appear here so you can add wait time, outcome, and
          notes.
        </p>
      ) : null}

      {meals.map((meal) => {
        const open = openId === meal.id;
        return (
          <section key={meal.id} className="rounded-3xl border border-line bg-surface p-4">
            <button
              type="button"
              onClick={() => setOpenId(open ? null : meal.id)}
              className="w-full text-left"
            >
              <p className="font-semibold">{meal.name}</p>
              <p className="mt-1 text-xs text-muted">
                {formatWhen(meal.createdAt)} · {meal.category} · {meal.carbsG}g
                carbs
                {meal.outcome ? ` · ${meal.outcome}` : ""}
              </p>
            </button>

            {open ? (
              <div className="mt-4 space-y-3">
                <label className="block text-sm">
                  <span className="mb-1 block text-muted">Wait duration (minutes)</span>
                  <input
                    type="number"
                    min={0}
                    value={meal.waitMinutes ?? ""}
                    onChange={(event) =>
                      updateMeal(meal.id, {
                        waitMinutes:
                          event.target.value === ""
                            ? undefined
                            : Number(event.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-line bg-background px-3 py-2"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  {OUTCOMES.map((outcome) => (
                    <button
                      key={outcome}
                      type="button"
                      onClick={() => updateMeal(meal.id, { outcome })}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        meal.outcome === outcome
                          ? "bg-accent text-accent-fg"
                          : "border border-line"
                      }`}
                    >
                      {outcome}
                    </button>
                  ))}
                </div>
                <label className="block text-sm">
                  <span className="mb-1 block text-muted">Notes</span>
                  <textarea
                    value={meal.notes ?? ""}
                    onChange={(event) =>
                      updateMeal(meal.id, { notes: event.target.value })
                    }
                    rows={3}
                    className="w-full rounded-xl border border-line bg-background px-3 py-2"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => deleteMeal(meal.id)}
                  className="text-sm text-muted"
                >
                  Delete meal
                </button>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
