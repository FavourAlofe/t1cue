"use client";

import { useMemo, useState } from "react";
import { Camera, Search, Utensils } from "lucide-react";
import { DailyLedger } from "@/components/daily-ledger";
import { MacroFields } from "@/components/macro-fields";
import { useApp } from "@/components/providers";
import { SlowAbsorptionAlert } from "@/components/slow-absorption-alert";
import { fileToCompressedDataUrl } from "@/lib/image";
import {
  EMPTY_MACROS,
  normalizeMacros,
  scaleMacros,
} from "@/lib/macros";
import type {
  Confidence,
  FoodItem,
  Macros,
  MealCategory,
  MealSource,
  NutritionHit,
  VisionEstimate,
} from "@/lib/types";

const CATEGORIES: MealCategory[] = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snack",
  "Other",
];

type Tab = "photo" | "search" | "manual";

export default function MealsPage() {
  const { meals, settings, addMeal, startTimer, now } = useApp();
  const [tab, setTab] = useState<Tab>("manual");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<MealCategory>("Lunch");
  const [macros, setMacros] = useState<Macros>(EMPTY_MACROS);
  const [items, setItems] = useState<FoodItem[] | undefined>();
  const [source, setSource] = useState<MealSource>("manual");
  const [confidence, setConfidence] = useState<Confidence | undefined>();
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<NutritionHit[]>([]);
  const [grams, setGrams] = useState("100");
  const [savedSlowMeal, setSavedSlowMeal] = useState<Macros | null>(null);

  const resetDraft = () => {
    setName("");
    setMacros(EMPTY_MACROS);
    setItems(undefined);
    setSource("manual");
    setConfidence(undefined);
  };

  const applyEstimate = (estimate: VisionEstimate) => {
    setMacros(normalizeMacros(estimate.totals));
    setItems(estimate.items);
    setConfidence(estimate.confidence);
    setSource("ai");
    if (!name) setName(estimate.items[0]?.name || "Photo meal");
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setStatus("Estimating macros from photo…");
    try {
      const image = await fileToCompressedDataUrl(file);
      const response = await fetch("/api/vision-estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
      });
      const data = (await response.json()) as VisionEstimate & { error?: string };
      if (!response.ok) throw new Error(data.error || "Estimate failed.");
      applyEstimate(data);
      setStatus("Review and edit every value before saving.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Estimate failed.");
    }
  };

  const onSearch = async () => {
    if (!query.trim()) return;
    setStatus("Searching foods…");
    try {
      const response = await fetch(
        `/api/nutrition/search?q=${encodeURIComponent(query.trim())}`,
      );
      const data = (await response.json()) as {
        results?: NutritionHit[];
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Search failed.");
      setHits(data.results ?? []);
      setStatus(
        data.results?.length
          ? "Pick a food, then adjust the grams."
          : "No matches. Try another name or enter macros manually.",
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Search failed.");
    }
  };

  const applyHit = (hit: NutritionHit) => {
    const factor = (Number(grams) || 100) / 100;
    setName(hit.brand ? `${hit.name} (${hit.brand})` : hit.name);
    setMacros(scaleMacros(hit.per100g, factor));
    setSource("search");
    setConfidence(undefined);
    setItems(undefined);
  };

  const saveMeal = () => {
    const normalized = normalizeMacros(macros);
    addMeal({
      name: name.trim() || "Untitled meal",
      category,
      source,
      items,
      confidence,
      ...normalized,
    });
    setSavedSlowMeal(normalized);
    resetDraft();
    setStatus("Meal saved on this device.");
  };

  const tabs = useMemo(
    () =>
      [
        { id: "photo" as const, label: "Photo", icon: Camera },
        { id: "search" as const, label: "Search", icon: Search },
        { id: "manual" as const, label: "Manual", icon: Utensils },
      ] as const,
    [],
  );

  return (
    <div className="space-y-4">
      <DailyLedger meals={meals} targets={settings.targets} now={now} />

      <section className="rounded-3xl border border-line bg-surface p-4">
        <div className="mb-4 grid grid-cols-3 gap-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-sm ${
                  tab === item.id
                    ? "bg-accent text-accent-fg"
                    : "border border-line"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "photo" ? (
          <div className="space-y-3">
            <label className="block">
              <span className="mb-2 block text-sm text-muted">
                Snap a meal photo
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(event) => void onPhoto(event.target.files?.[0])}
                className="block w-full text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-muted">
                Or upload from gallery
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => void onPhoto(event.target.files?.[0])}
                className="block w-full text-sm"
              />
            </label>
            {confidence ? (
              <p className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                Confidence: {confidence}
              </p>
            ) : null}
            {source === "ai" ? (
              <p className="rounded-2xl bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-950 dark:bg-amber-950/40 dark:text-amber-50">
                AI estimate (±15–30% variance). Always verify nutrition labels or
                a food scale before making diabetes decisions.
              </p>
            ) : null}
          </div>
        ) : null}

        {tab === "search" ? (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Oatmeal, yogurt, apple…"
                className="flex-1 rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => void onSearch()}
                className="rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-fg"
              >
                Search
              </button>
            </div>
            <label className="block text-sm">
              <span className="mb-1 block text-muted">Grams</span>
              <input
                type="number"
                min={1}
                value={grams}
                onChange={(event) => setGrams(event.target.value)}
                className="w-28 rounded-xl border border-line bg-background px-3 py-2"
              />
            </label>
            <ul className="space-y-2">
              {hits.map((hit) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    onClick={() => applyHit(hit)}
                    className="w-full rounded-2xl border border-line px-3 py-2 text-left text-sm"
                  >
                    <span className="font-medium">{hit.name}</span>
                    <span className="mt-1 block text-xs text-muted">
                      {hit.source.toUpperCase()} · {hit.servingLabel} ·{" "}
                      {hit.per100g.carbsG}g carbs / 100g
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-4 space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block text-muted">Meal name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-muted">Category</span>
            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as MealCategory)
              }
              className="w-full rounded-xl border border-line bg-background px-3 py-2"
            >
              {CATEGORIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <MacroFields
            value={macros}
            onChange={(next) => {
              const autoNet =
                next.carbsG !== macros.carbsG || next.fiberG !== macros.fiberG;
              setMacros(
                normalizeMacros({
                  ...next,
                  netCarbsG: autoNet
                    ? Math.max(0, next.carbsG - next.fiberG)
                    : next.netCarbsG,
                }),
              );
            }}
          />
          <SlowAbsorptionAlert
            macros={macros}
            onStart={(hours) =>
              startTimer({
                kind: "digestion",
                label: `${hours}h digestion check-in`,
                durationMs: hours * 60 * 60 * 1000,
              })
            }
          />
          <button
            type="button"
            onClick={saveMeal}
            className="w-full rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-accent-fg"
          >
            Save meal
          </button>
          {status ? <p className="text-sm text-muted">{status}</p> : null}
        </div>
      </section>

      {savedSlowMeal ? (
        <SlowAbsorptionAlert
          macros={savedSlowMeal}
          onStart={(hours) =>
            startTimer({
              kind: "digestion",
              label: `${hours}h digestion check-in`,
              durationMs: hours * 60 * 60 * 1000,
            })
          }
        />
      ) : null}
    </div>
  );
}
