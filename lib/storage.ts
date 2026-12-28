import { DEFAULT_TARGETS, normalizeMacros } from "./macros";
import type {
  ActiveTimer,
  MealLog,
  Settings,
  ThemePreference,
} from "./types";

const KEYS = {
  meals: "t1cue.meals.v1",
  timers: "t1cue.timers.v1",
  settings: "t1cue.settings.v1",
  onboarded: "t1cue.onboarded.v1",
} as const;

const STORE_EVENT = "t1cue-store";

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  targets: DEFAULT_TARGETS,
  notificationsEnabled: false,
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(STORE_EVENT));
}

export function subscribeStore(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(STORE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(STORE_EVENT, onStoreChange);
  };
}

export function loadMeals(): MealLog[] {
  const meals = readJson<MealLog[]>(KEYS.meals, []);
  return Array.isArray(meals) ? meals : [];
}

export function saveMeals(meals: MealLog[]) {
  writeJson(KEYS.meals, meals);
}

export function loadTimers(): ActiveTimer[] {
  const timers = readJson<ActiveTimer[]>(KEYS.timers, []);
  return Array.isArray(timers) ? timers : [];
}

export function saveTimers(timers: ActiveTimer[]) {
  writeJson(KEYS.timers, timers);
}

export function loadSettings(): Settings {
  const stored = readJson<Partial<Settings>>(KEYS.settings, {});
  const theme: ThemePreference =
    stored.theme === "light" || stored.theme === "dark" || stored.theme === "system"
      ? stored.theme
      : "system";

  return {
    theme,
    targets: normalizeMacros({ ...DEFAULT_TARGETS, ...stored.targets }),
    notificationsEnabled: Boolean(stored.notificationsEnabled),
  };
}

export function saveSettings(settings: Settings) {
  writeJson(KEYS.settings, settings);
}

export function loadOnboarded(): boolean {
  return readJson<boolean>(KEYS.onboarded, false) === true;
}

export function saveOnboarded(value: boolean) {
  writeJson(KEYS.onboarded, value);
}

export function clearAllLocalData() {
  Object.values(KEYS).forEach((key) => window.localStorage.removeItem(key));
  window.dispatchEvent(new Event(STORE_EVENT));
}

export function applyThemeClass(theme: ThemePreference) {
  const dark =
    theme === "dark" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

let mealsCache: MealLog[] = [];
let mealsRaw = "";
let timersCache: ActiveTimer[] = [];
let timersRaw = "";
let settingsCache: Settings = DEFAULT_SETTINGS;
let settingsRaw = "";
let onboardedCache = false;

export function getMealsSnapshot(): MealLog[] {
  const raw = window.localStorage.getItem(KEYS.meals) ?? "";
  if (raw === mealsRaw) return mealsCache;
  mealsRaw = raw;
  mealsCache = loadMeals();
  return mealsCache;
}

export function getTimersSnapshot(): ActiveTimer[] {
  const raw = window.localStorage.getItem(KEYS.timers) ?? "";
  if (raw === timersRaw) return timersCache;
  timersRaw = raw;
  timersCache = loadTimers();
  return timersCache;
}

export function getSettingsSnapshot(): Settings {
  const raw = window.localStorage.getItem(KEYS.settings) ?? "";
  if (raw === settingsRaw) return settingsCache;
  settingsRaw = raw;
  settingsCache = loadSettings();
  return settingsCache;
}

export function getOnboardedSnapshot(): boolean {
  const next = loadOnboarded();
  if (next === onboardedCache) return onboardedCache;
  onboardedCache = next;
  return onboardedCache;
}

const SERVER_MEALS: MealLog[] = [];
const SERVER_TIMERS: ActiveTimer[] = [];

export function getServerMeals(): MealLog[] {
  return SERVER_MEALS;
}

export function getServerTimers(): ActiveTimer[] {
  return SERVER_TIMERS;
}

export function getServerSettings(): Settings {
  return DEFAULT_SETTINGS;
}

export function getServerOnboarded(): boolean {
  return false;
}
