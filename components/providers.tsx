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
import {
  applyThemeClass,
  clearAllLocalData,
  getMealsSnapshot,
  getOnboardedSnapshot,
  getServerMeals,
  getServerOnboarded,
  getServerSettings,
  getServerTimers,
  getSettingsSnapshot,
  getTimersSnapshot,
  saveMeals,
  saveOnboarded,
  saveSettings,
  saveTimers,
  subscribeStore,
} from "@/lib/storage";
import type {
  ActiveTimer,
  MealLog,
  Settings,
  TimerKind,
} from "@/lib/types";

type AppContextValue = {
  hydrated: boolean;
  meals: MealLog[];
  timers: ActiveTimer[];
  settings: Settings;
  onboarded: boolean;
  now: number;
  addMeal: (meal: Omit<MealLog, "id" | "createdAt"> & { createdAt?: number }) => MealLog;
  updateMeal: (id: string, patch: Partial<MealLog>) => void;
  deleteMeal: (id: string) => void;
  startTimer: (input: {
    kind: TimerKind;
    label: string;
    durationMs: number;
  }) => void;
  cancelTimer: (id: string) => void;
  dismissTimer: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  completeOnboarding: () => void;
  wipeLocalData: () => void;
};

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
  const notifiedIds = useRef(new Set<string>());

  const timers = useMemo(
    () =>
      storedTimers.map((timer) => ({
        ...timer,
        completed: timer.completed || (now > 0 && timer.endTimestamp <= now),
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

      const due = getTimersSnapshot().filter(
        (timer) => timer.endTimestamp <= current && !notifiedIds.current.has(timer.id),
      );
      if (due.length === 0) return;

      for (const timer of due) notifiedIds.current.add(timer.id);
      void playChime();
      if (getSettingsSnapshot().notificationsEnabled) {
        for (const timer of due) {
          showTimerNotification("T1Cue timer finished", timer.label);
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    const onVis = () => tick();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
    };
  }, []);

  const addMeal = useCallback(
    (meal: Omit<MealLog, "id" | "createdAt"> & { createdAt?: number }) => {
      const saved: MealLog = {
        ...meal,
        id: createId(),
        createdAt: meal.createdAt ?? Date.now(),
      };
      saveMeals([saved, ...getMealsSnapshot()]);
      return saved;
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
      void unlockAudio();
      const startedAt = Date.now();
      const timer: ActiveTimer = {
        id: createId(),
        kind: input.kind,
        label: input.label,
        durationMs: input.durationMs,
        startedAt,
        endTimestamp: startedAt + input.durationMs,
        completed: false,
        notified: false,
      };
      saveTimers([
        timer,
        ...getTimersSnapshot().filter(
          (item) => item.kind !== input.kind || item.endTimestamp <= startedAt,
        ),
      ]);
    },
    [],
  );

  const cancelTimer = useCallback((id: string) => {
    saveTimers(getTimersSnapshot().filter((timer) => timer.id !== id));
  }, []);

  const dismissTimer = useCallback((id: string) => {
    saveTimers(getTimersSnapshot().filter((timer) => timer.id !== id));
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
      settings,
      onboarded,
      now,
      addMeal,
      updateMeal,
      deleteMeal,
      startTimer,
      cancelTimer,
      dismissTimer,
      updateSettings,
      completeOnboarding,
      wipeLocalData,
    }),
    [
      hydrated,
      meals,
      timers,
      settings,
      onboarded,
      now,
      addMeal,
      updateMeal,
      deleteMeal,
      startTimer,
      cancelTimer,
      dismissTimer,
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
