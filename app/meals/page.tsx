"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Camera, Search, Utensils } from "lucide-react";
import { DailyLedger } from "@/components/daily-ledger";
import { MacroFields } from "@/components/macro-fields";
import { useApp } from "@/components/providers";
import { SlowAbsorptionAlert } from "@/components/slow-absorption-alert";
import { fileToCompressedDataUrl } from "@/lib/image";
import { VISION_PROVIDER } from "@/lib/legal";
import {
  EMPTY_MACROS,
  formatMacro,
  hasAnyMacro,
  macrosForGrams,
  normalizeMacros,
} from "@/lib/macros";
import { matchingWait } from "@/lib/timers";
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

type SavedMeal = { key: number; name: string; macros: Macros };

export default function MealsPage() {
  const { meals, settings, updateSettings, addMeal, lastWait, clearLastWait, now } =
    useApp();
  const [tab, setTab] = useState<Tab>("manual");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<MealCategory>("Lunch");
  const [macros, setMacros] = useState<Macros>(EMPTY_MACROS);
  const [items, setItems] = useState<FoodItem[] | undefined>();
  const [source, setSource] = useState<MealSource>("manual");
  const [confidence, setConfidence] = useState<Confidence | undefined>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<NutritionHit[]>([]);
  const [selected, setSelected] = useState<NutritionHit | null>(null);
  const [grams, setGrams] = useState("100");
  const [attachWait, setAttachWait] = useState(true);
  const [saved, setSaved] = useState<SavedMeal | null>(null);

  const wait = matchingWait(lastWait, now);

  const resetDraft = () => {
    setName("");
    setMacros(EMPTY_MACROS);
    setItems(undefined);
    setSource("manual");
    setConfidence(undefined);
    setSelected(null);
    setGrams("100");
    setAttachWait(true);
  };

  const applyEstimate = (estimate: VisionEstimate) => {
    const totals = normalizeMacros(estimate.totals);
    if (!hasAnyMacro(totals) && estimate.items.length === 0) {
      setStatus("No food was recognized. Try another photo or enter macros manually.");
      return;
    }
    setMacros(totals);
    setItems(estimate.items);
    setConfidence(estimate.confidence);
    setSource("ai");
    setSelected(null);
    if (!name) setName(estimate.items[0]?.name || "Photo meal");
    setStatus(
      totals.carbsG === null
        ? "The estimate has no carb value. Check a label and enter it yourself."
        : "Review and edit every value before saving.",
    );
  };

  const onPhoto = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file || busy) return;
    setBusy(true);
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
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Estimate failed.");
    } finally {
      // Lets the same photo be chosen again.
      input.value = "";
      setBusy(false);
    }
  };

  const onSearch = async () => {
    if (!query.trim() || busy) return;
    setBusy(true);
    setStatus("Searching foods…");
    try {
      const response = await fetch("/api/nutrition/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim() }),
      });
      const data = (await response.json()) as {
        results?: NutritionHit[];
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Search failed.");
      setHits(data.results ?? []);
      setStatus(
        data.results?.length
          ? "Pick a food, then set the grams you're eating."
          : "No matches. Try another name or enter macros manually.",
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Search failed.");
    } finally {
      setBusy(false);
    }
  };

  const applyHit = (hit: NutritionHit) => {
    setSelected(hit);
    setName(hit.brand ? `${hit.name} (${hit.brand})` : hit.name);
    setMacros(macrosForGrams(hit.per100g, grams));
    setSource("search");
    setConfidence(undefined);
    setItems(undefined);
    setStatus(
      hit.per100g.carbsG === null
        ? "This entry has no carb value. Check the label and enter it yourself."
        : "",
    );
  };

  const onGrams = (next: string) => {
    setGrams(next);
    // Keep the macros in step with the weight, or the logged carbs are wrong.
    if (selected) setMacros(macrosForGrams(selected.per100g, next));
  };

  const saveMeal = () => {
    const normalized = normalizeMacros(macros);
    if (!hasAnyMacro(normalized)) {
      setStatus(
        selected
          ? "Enter the grams, or fill in at least one macro."
          : "Fill in at least one macro before saving. Enter 0 if it really is 0.",
      );
      return;
    }
    const mealName = name.trim() || "Untitled meal";
    const waitMinutes = wait && attachWait ? wait.minutes : undefined;
    const ok = addMeal({
      name: mealName,
      category,
      source,
      items,
      confidence,
      waitMinutes,
      ...normalized,
    });
    if (!ok) {
      setStatus("This browser couldn't save the meal. Its storage may be full or blocked.");
      return;
    }
    if (waitMinutes !== undefined) clearLastWait();
    setSaved({ key: Date.now(), name: mealName, macros: normalized });
    resetDraft();
    setStatus(
      normalized.carbsG === null
        ? "Meal saved on this device with carbs marked unknown."
        : "Meal saved on this device.",
    );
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

        {tab === "photo" && !settings.photoConsent ? (
          <div className="rounded-2xl bg-accent-soft p-3 text-sm leading-6">
            <p className="font-semibold">Before you send a photo</p>
            <p className="mt-1">
              Your photo is sent to {VISION_PROVIDER} in the United States to
              estimate macros. T1Cue doesn&apos;t keep it, but {VISION_PROVIDER} may
              hold it for up to 30 days, or longer if the law requires. Keep
              people, faces and documents out of the shot.{" "}
              <Link href="/privacy" className="underline">
                Privacy Policy
              </Link>
            </p>
            <button
              type="button"
              onClick={() => updateSettings({ photoConsent: true })}
              className="mt-3 rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-fg"
            >
              I agree to send meal photos
            </button>
          </div>
        ) : null}

        {tab === "photo" && settings.photoConsent ? (
          <div className="space-y-3">
            <label className="block">
              <span className="mb-2 block text-sm text-muted">Snap a meal photo</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                disabled={busy}
                onChange={(event) => void onPhoto(event.target)}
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
                disabled={busy}
                onChange={(event) => void onPhoto(event.target)}
                className="block w-full text-sm"
              />
            </label>
          </div>
        ) : null}

        {tab === "search" ? (
          <div className="space-y-3">
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void onSearch();
              }}
            >
              <input
                aria-label="Food name"
                maxLength={80}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Oatmeal, yogurt, apple…"
                className="min-w-0 flex-1 rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-fg"
              >
                Search
              </button>
            </form>
            <label className="block text-sm">
              <span className="mb-1 block text-muted">Grams you&apos;re eating</span>
              <input
                type="number"
                min={1}
                value={grams}
                onChange={(event) => onGrams(event.target.value)}
                className="w-28 rounded-xl border border-line bg-background px-3 py-2"
              />
            </label>
            {selected ? (
              <p className="text-xs leading-5 text-muted">
                Changing the grams recalculates every macro below.
              </p>
            ) : null}
            <ul className="space-y-2">
              {hits.map((hit) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    onClick={() => applyHit(hit)}
                    aria-pressed={selected?.id === hit.id}
                    className={`w-full rounded-2xl border px-3 py-2 text-left text-sm ${
                      selected?.id === hit.id ? "border-accent bg-accent-soft" : "border-line"
                    }`}
                  >
                    <span className="font-medium">
                      {hit.name}
                      {hit.brand ? ` (${hit.brand})` : ""}
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      {hit.source === "usda" ? "USDA" : "Open Food Facts"} · carbs{" "}
                      {formatMacro(hit.per100g.carbsG)} per 100 g
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-xs leading-5 text-muted">
              Data: USDA FoodData Central and{" "}
              <a
                href="https://world.openfoodfacts.org"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                Open Food Facts
              </a>{" "}
              (
              <a
                href="https://opendatacommons.org/licenses/odbl/1-0/"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                ODbL
              </a>
              ). Entries can be wrong, so check the label.
            </p>
          </div>
        ) : null}

        <div className="mt-4 space-y-3">
          {source === "ai" ? (
            <div className="space-y-2">
              {confidence ? (
                <p className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                  Confidence: {confidence}
                </p>
              ) : null}
              <p className="rounded-2xl bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-950 dark:bg-amber-950/40 dark:text-amber-50">
                AI estimate (±15–30% variance). Always verify nutrition labels or a
                food scale before making diabetes decisions.
              </p>
            </div>
          ) : null}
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
          <MacroFields value={macros} onChange={setMacros} />
          <p className="text-xs leading-5 text-muted">
            Leave a value blank if you don&apos;t know it. Blank is saved as unknown,
            not 0.
          </p>
          <SlowAbsorptionAlert
            key={`draft-${saved?.key ?? 0}`}
            macros={macros}
            mealName={name.trim() || undefined}
          />
          {wait ? (
            <label className="flex items-start gap-2 text-sm leading-6">
              <input
                type="checkbox"
                checked={attachWait}
                onChange={(event) => setAttachWait(event.target.checked)}
                className="mt-1 h-4 w-4"
              />
              Add your last {wait.minutes} min wait to this meal
            </label>
          ) : null}
          <button
            type="button"
            onClick={saveMeal}
            className="w-full rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-accent-fg"
          >
            Save meal
          </button>
          <p role="status" className="text-sm text-muted">
            {status}
          </p>
        </div>
      </section>

      {saved ? (
        <SlowAbsorptionAlert
          key={`saved-${saved.key}`}
          macros={saved.macros}
          mealName={saved.name}
        />
      ) : null}
    </div>
  );
}
