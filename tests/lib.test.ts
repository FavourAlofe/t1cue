import assert from "node:assert/strict";
import { test } from "node:test";
import { mealsToCsv } from "../lib/csv.ts";
import {
  EMPTY_MACROS,
  macrosForGrams,
  mealsForDay,
  normalizeMacros,
  readMacro,
  sumMacro,
} from "../lib/macros.ts";
import { mapOffProduct, mapUsdaFood } from "../lib/nutrition.ts";
import { createRateLimiter, isSameOrigin } from "../lib/rate-limit.ts";
import {
  parseSiteReminder,
  siteAlertDue,
  siteDueAt,
  siteReminderIcs,
} from "../lib/site-reminder.ts";
import {
  dueTimers,
  isRinging,
  matchingWait,
  parseMinutes,
  remainingMs,
  sortRunning,
} from "../lib/timers.ts";
import type { ActiveTimer, MealLog } from "../lib/types.ts";
import { parseVisionEstimate } from "../lib/vision.ts";

const meal = (patch: Partial<MealLog>): MealLog => ({
  id: "1",
  createdAt: 0,
  name: "Meal",
  category: "Lunch",
  source: "manual",
  ...EMPTY_MACROS,
  ...patch,
});

const timer = (patch: Partial<ActiveTimer>): ActiveTimer => ({
  id: "t",
  kind: "prebolus",
  label: "",
  durationMs: 1000,
  startedAt: 0,
  endTimestamp: 1000,
  ...patch,
});

test("missing or invalid macros are unknown, and a real 0 stays 0", () => {
  for (const value of [undefined, null, "", " ", "abc", NaN, -1, true, {}]) {
    assert.equal(readMacro(value), null);
  }
  assert.equal(readMacro(0), 0);
  assert.equal(readMacro("0"), 0);
  assert.equal(readMacro("12.34"), 12.3);
});

test("macros follow the weight that was typed", () => {
  const per100g = normalizeMacros({ carbsG: 60, fiberG: 10 });
  assert.equal(macrosForGrams(per100g, "100").carbsG, 60);
  assert.equal(macrosForGrams(per100g, "250").carbsG, 150);
  assert.equal(macrosForGrams(per100g, "250").netCarbsG, 125);
  assert.deepEqual(macrosForGrams(per100g, ""), EMPTY_MACROS);
  assert.deepEqual(macrosForGrams(per100g, "0"), EMPTY_MACROS);
  assert.equal(macrosForGrams(normalizeMacros({}), "250").carbsG, null);
});

test("foods without nutrition data never report 0 carbs", () => {
  const off = mapOffProduct({ product_name: "Granola", nutriments: {} });
  assert.equal(off?.per100g.carbsG, null);
  const usda = mapUsdaFood({ description: "Oats", foodNutrients: [] });
  assert.equal(usda?.per100g.carbsG, null);
});

test("Open Food Facts net carbs stay unknown when fiber may be excluded already", () => {
  const nutriments = { carbohydrates_100g: 60, fiber_100g: 10 };
  const hit = mapOffProduct({ product_name: "Bran", nutriments });
  assert.equal(hit?.per100g.carbsG, 60);
  assert.equal(hit?.per100g.netCarbsG, null);
});

test("AI estimates derive net carbs and flag missing carbs", () => {
  const derived = parseVisionEstimate({
    totals: { carbsG: 60, fiberG: 5, netCarbsG: null },
    confidence: "high",
  });
  assert.equal(derived.totals.netCarbsG, 55);
  assert.equal(derived.confidence, "high");

  const missing = parseVisionEstimate({ totals: { calories: 500 }, confidence: "high" });
  assert.equal(missing.totals.carbsG, null);
  assert.equal(missing.confidence, "low");
});

test("daily totals count meals with unknown values", () => {
  const total = sumMacro([meal({ carbsG: 40 }), meal({ carbsG: null })], "carbsG");
  assert.deepEqual(total, { value: 40, unknownCount: 1 });
});

test("a day follows the calendar when clocks change", () => {
  // Clocks go back on 1 Nov 2026 in most of North America: a 25-hour day.
  const late = new Date(2026, 10, 1, 23, 30).getTime();
  const nextDay = new Date(2026, 10, 2, 0, 5).getTime();
  const noon = new Date(2026, 10, 1, 12).getTime();
  const meals = [meal({ id: "late", createdAt: late }), meal({ id: "next", createdAt: nextDay })];
  assert.deepEqual(mealsForDay(meals, noon).map((item) => item.id), ["late"]);
});

test("a finished timer alerts once, and only a low rescue timer keeps ringing", () => {
  assert.equal(dueTimers([timer({})], 999).length, 0);
  assert.equal(dueTimers([timer({})], 1000).length, 1);
  assert.equal(dueTimers([timer({ alertedAt: 1000 })], 5000).length, 0);

  const minute = 60_000;
  assert.equal(isRinging(timer({ alertedAt: 0 }), minute), false);
  assert.equal(isRinging(timer({ alertedAt: 0, kind: "rescue" }), 5 * minute), true);
  assert.equal(isRinging(timer({ alertedAt: 0, kind: "rescue" }), 11 * minute), false);
});

test("a low rescue timer is always shown first", () => {
  const list = sortRunning([
    { ...timer({ id: "wait", endTimestamp: 10 }), completed: false },
    { ...timer({ id: "low", kind: "rescue", endTimestamp: 99 }), completed: false },
    { ...timer({ id: "done" }), completed: true },
  ]);
  assert.deepEqual(list.map((item) => item.id), ["low", "wait"]);
});

test("the countdown never shows more than the full time", () => {
  assert.equal(remainingMs(timer({}), -200), 1000);
  assert.equal(remainingMs(timer({}), 400), 600);
  assert.equal(remainingMs(timer({}), 5000), 0);
});

test("custom minutes must be sensible", () => {
  assert.equal(parseMinutes("12"), 12);
  for (const text of ["", "0", "-5", "abc", "241"]) assert.equal(parseMinutes(text), null);
});

test("an old wait is not attached to a new meal", () => {
  const wait = { timerId: "t", startedAt: 1, minutes: 15 };
  assert.equal(matchingWait(wait, 60_000), wait);
  assert.equal(matchingWait(wait, 4 * 60 * 60 * 1000), null);
});

test("the site reminder is due after the chosen days and alerts once", () => {
  const changedAt = new Date(2026, 9, 30, 9, 0).getTime();
  const reminder = { changedAt, intervalDays: 3 };
  const due = siteDueAt(reminder);
  assert.equal(due, new Date(2026, 10, 2, 9, 0).getTime());
  assert.equal(siteAlertDue(reminder, due - 1), false);
  assert.equal(siteAlertDue(reminder, due), true);
  assert.equal(siteAlertDue({ ...reminder, alertedFor: due }, due + 1), false);
  assert.equal(parseSiteReminder({ changedAt, intervalDays: 0 }), null);
  assert.match(
    siteReminderIcs(Date.UTC(2026, 11, 31, 23, 20), 0),
    /DTSTART:20261231T232000Z\r\n/,
  );
});

test("CSV export leaves unknowns blank and defuses formulas", () => {
  const csv = mealsToCsv([meal({ name: '=HYPERLINK("x")', carbsG: null, fatG: 0 })]);
  assert.match(csv, /"'=HYPERLINK\(""x""\)",Lunch,manual,,,,,,0,/);
});

test("rate limits reset after the window and are kept per visitor", () => {
  const check = createRateLimiter(2, 1000);
  assert.equal(check("a", 0).allowed, true);
  assert.equal(check("a", 1).allowed, true);
  assert.equal(check("a", 2).allowed, false);
  assert.equal(check("b", 2).allowed, true);
  assert.equal(check("a", 1000).allowed, true);
});

test("other websites cannot call the API", () => {
  const request = (headers: Record<string, string>) =>
    new Request("https://t1cue.vercel.app/api", { headers });
  assert.equal(isSameOrigin(request({ "sec-fetch-site": "same-origin" })), true);
  assert.equal(isSameOrigin(request({ "sec-fetch-site": "cross-site" })), false);
  assert.equal(isSameOrigin(request({})), false);
});
