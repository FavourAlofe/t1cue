"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { playChime, unlockAudio } from "@/lib/audio";
import { createId } from "@/lib/macros";
import { showTimerNotification } from "@/lib/notifications";
import { siteAlertDue, siteDueAt } from "@/lib/site-reminder";
import { cueText, dueTimers, isRinging } from "@/lib/timers";
import {
  applyThemeClass,
  clearAllLocalData,
  getLastWaitSnapshot,
  getMealsSnapshot,
  getOnboardedSnapshot,
  getServerMeals,
  getServerNull,
  getServerOnboarded,
  getServerSettings,
  getServerTimers,
  getSettingsSnapshot,
  getSiteSnapshot,
  getTimersSnapshot,
  saveLastWait,
  saveMeals,
  saveOnboarded,
  saveSettings,
  saveSiteReminder,
  saveTimers,
  subscribeStore,
} from "@/lib/storage";
import type {
  ActiveTimer,
  LastWait,
  MealLog,
  Settings,
  SiteReminder,
  TimerKind,
  TimerView,
} from "@/lib/types";

type AppContextValue = {
  hydrated: boolean;
  meals: MealLog[];
  timers: TimerView[];
  lastWait: LastWait | null;
  site: SiteReminder | null;
  settings: Settings;
  onboarded: boolean;
  now: number;
  addMeal: (meal: Omit<MealLog, "id" | "createdAt"> & { createdAt?: number }) => boolean;
  updateMeal: (id: string, patch: Partial<MealLog>) => void;
  deleteMeal: (id: string) => void;
  startTimer: (input: {
    kind: TimerKind;
    label: string;
    durationMs: number;
  }) => void;
  cancelTimer: (id: string) => void;
  dismissTimer: (id: string) => void;
  clearLastWait: () => void;
  setSite: (reminder: SiteReminder | null) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  completeOnboarding: () => void;
  wipeLocalData: () => void;
};

const CHIME_REPEAT_MS = 4000;

const AppContext = createContext<AppContextValue | null>(null);

function subscribeHydration() {
  return () => {};
}

function getHydratedSnapshot() {
  return true;
}

function getServerHydratedSnapshot() {
  return false;
}

export function Providers({ children }: { children: ReactNode }) {
  const meals = useSyncExternalStore(
    subscribeStore,
    getMealsSnapshot,
    getServerMeals,
  );
  const storedTimers = useSyncExternalStore(
    subscribeStore,
    getTimersSnapshot,
    getServerTimers,
  );
  const lastWait = useSyncExternalStore(
    subscribeStore,
    getLastWaitSnapshot,
    getServerNull,
  );
  const site = useSyncExternalStore(subscribeStore, getSiteSnapshot, getServerNull);
  const settings = useSyncExternalStore(
    subscribeStore,
    getSettingsSnapshot,
    getServerSettings,
  );
  const onboarded = useSyncExternalStore(
    subscribeStore,
    getOnboardedSnapshot,
    getServerOnboarded,
  );
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );
  const [now, setNow] = useState(0);
  const lastChimeAt = useRef(0);

  const timers = useMemo(
    () =>
      storedTimers.map((timer) => ({
        ...timer,
        completed: now > 0 && timer.endTimestamp <= now,
      })),
    [now, storedTimers],
  );

  useEffect(() => {
    applyThemeClass(settings.theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyThemeClass(settings.theme);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [settings.theme]);

  useEffect(() => {
    const tick = () => {
      const current = Date.now();
      setNow(current);

      const notify = getSettingsSnapshot().notificationsEnabled;
      const due = dueTimers(getTimersSnapshot(), current);
      if (due.length > 0) {
        const dueIds = new Set(due.map((timer) => timer.id));
        saveTimers(
          getTimersSnapshot().map((timer) =>
            dueIds.has(timer.id) ? { ...timer, alertedAt: current } : timer,
          ),
        );
        if (notify) {
          for (const timer of due) {
            const cue = cueText(timer.kind);
            void showTimerNotification(cue.title, cue.body, timer.id);
          }
        }
      }

      const ringing = getTimersSnapshot().filter((timer) => isRinging(timer, current));
      if (ringing.length > 0 && current - lastChimeAt.current >= CHIME_REPEAT_MS) {
        lastChimeAt.current = current;
        playChime(ringing.some((timer) => timer.kind === "rescue"));
      }

      const reminder = getSiteSnapshot();
      if (reminder && siteAlertDue(reminder, current)) {
        saveSiteReminder({ ...reminder, alertedFor: siteDueAt(reminder) });
        playChime();
        if (notify) {
          void showTimerNotification(
            "Site change due",
            "Your site replacement reminder is due.",
            "t1cue-site",
          );
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    const onVis = () => tick();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    window.addEventListener("pointerdown", unlockAudio);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
      window.removeEventListener("pointerdown", unlockAudio);
    };
  }, []);

  // Keep the screen on during short timers, since phones pause pages when locked.
  const keepAwake = timers.some(
    (timer) => !timer.completed && timer.kind !== "digestion",
  );
  useEffect(() => {
    if (!keepAwake || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let ended = false;
    const acquire = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (ended) void next.release();
        else lock = next;
      } catch {
        // Low battery or unsupported: the on-screen warning still applies.
      }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, [keepAwake]);

  const addMeal = useCallback(
    (meal: Omit<MealLog, "id" | "createdAt"> & { createdAt?: number }) => {
      const saved: MealLog = {
        ...meal,
        id: createId(),
        createdAt: meal.createdAt ?? Date.now(),
      };
      return saveMeals([saved, ...getMealsSnapshot()]);
    },
    [],
  );

  const updateMeal = useCallback((id: string, patch: Partial<MealLog>) => {
    saveMeals(
      getMealsSnapshot().map((meal) =>
        meal.id === id ? { ...meal, ...patch, id } : meal,
      ),
    );
  }, []);

  const deleteMeal = useCallback((id: string) => {
    saveMeals(getMealsSnapshot().filter((meal) => meal.id !== id));
  }, []);

  const startTimer = useCallback(
    (input: { kind: TimerKind; label: string; durationMs: number }) => {
      unlockAudio();
      const startedAt = Date.now();
      const timer: ActiveTimer = {
        id: createId(),
        kind: input.kind,
        label: input.label,
        durationMs: input.durationMs,
        startedAt,
        endTimestamp: startedAt + input.durationMs,
      };
      saveTimers([
        timer,
        ...getTimersSnapshot().filter(
          (item) =>
            // One wait and one rescue timer at a time. Check-ins can overlap.
            input.kind === "digestion" || item.kind !== input.kind,
        ),
      ]);
      if (input.kind === "prebolus") {
        saveLastWait({
          timerId: timer.id,
          startedAt,
          minutes: Math.round(input.durationMs / 60_000),
        });
      }
    },
    [],
  );

  const cancelTimer = useCallback((id: string) => {
    // A cancelled wait should not be attached to a meal.
    if (getLastWaitSnapshot()?.timerId === id) saveLastWait(null);
    saveTimers(getTimersSnapshot().filter((timer) => timer.id !== id));
  }, []);

  const dismissTimer = useCallback((id: string) => {
    saveTimers(getTimersSnapshot().filter((timer) => timer.id !== id));
  }, []);

  const clearLastWait = useCallback(() => {
    saveLastWait(null);
  }, []);

  const setSite = useCallback((reminder: SiteReminder | null) => {
    unlockAudio();
    saveSiteReminder(reminder);
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    const current = getSettingsSnapshot();
    saveSettings({
      ...current,
      ...patch,
      targets: patch.targets ?? current.targets,
    });
  }, []);

  const completeOnboarding = useCallback(() => {
    saveOnboarded(true);
  }, []);

  const wipeLocalData = useCallback(() => {
    clearAllLocalData();
    applyThemeClass("system");
  }, []);

  const value = useMemo(
    () => ({
      hydrated,
      meals,
      timers,
      lastWait,
      site,
      settings,
      onboarded,
      now,
      addMeal,
      updateMeal,
      deleteMeal,
      startTimer,
      cancelTimer,
      dismissTimer,
      clearLastWait,
      setSite,
      updateSettings,
      completeOnboarding,
      wipeLocalData,
    }),
    [
      hydrated,
      meals,
      timers,
      lastWait,
      site,
      settings,
      onboarded,
      now,
      addMeal,
      updateMeal,
      deleteMeal,
      startTimer,
      cancelTimer,
      dismissTimer,
      clearLastWait,
      setSite,
      updateSettings,
      completeOnboarding,
      wipeLocalData,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within Providers");
  return ctx;
}
