"use client";

import { useMemo, useState } from "react";
import { Bell, TimerReset } from "lucide-react";
import { useApp } from "@/components/providers";
import { unlockAudio } from "@/lib/audio";
import { formatClock } from "@/lib/format";
import { requestNotificationPermission } from "@/lib/notifications";

const PRESETS = [5, 15, 20];

export default function TimerPage() {
  const {
    timers,
    now,
    startTimer,
    cancelTimer,
    dismissTimer,
    settings,
    updateSettings,
  } = useApp();
  const [customMinutes, setCustomMinutes] = useState("12");
  const [label, setLabel] = useState("Just Bolused — Waiting to Eat");
  const [permissionNote, setPermissionNote] = useState("");

  const active = useMemo(
    () => timers.filter((timer) => !timer.completed),
    [timers],
  );
  const finished = useMemo(
    () => timers.filter((timer) => timer.completed),
    [timers],
  );

  const startMinutes = (minutes: number, kind: "prebolus" | "rescue", nextLabel: string) => {
    startTimer({
      kind,
      label: nextLabel,
      durationMs: Math.max(1, minutes) * 60 * 1000,
    });
  };

  const enableNotifications = async () => {
    await unlockAudio();
    const permission = await requestNotificationPermission();
    const granted = permission === "granted";
    updateSettings({ notificationsEnabled: granted });
    setPermissionNote(
      granted
        ? "Notifications are on for this device."
        : "Notifications were not granted. The chime still plays in this tab.",
    );
  };

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">Pre-bolus countdown</p>
        <p className="mt-2 font-mono text-6xl font-semibold tracking-tight">
          {active[0]
            ? formatClock(active[0].endTimestamp - now)
            : "00:00"}
        </p>
        <p className="mt-2 text-sm text-muted">
          {active[0]?.label ?? "Choose a wait window, then eat when the cue hits 00:00."}
        </p>
      </section>

      {finished.map((timer) => (
        <section
          key={timer.id}
          className="rounded-3xl border border-accent/40 bg-accent-soft p-4"
        >
          <p className="font-semibold">Cue: {timer.label}</p>
          <p className="mt-1 text-sm text-muted">Timer reached 00:00.</p>
          <button
            type="button"
            onClick={() => dismissTimer(timer.id)}
            className="mt-3 rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-fg"
          >
            Dismiss
          </button>
        </section>
      ))}

      {active.map((timer) => (
        <section
          key={timer.id}
          className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3"
        >
          <div>
            <p className="text-sm font-medium">{timer.label}</p>
            <p className="font-mono text-lg">{formatClock(timer.endTimestamp - now)}</p>
          </div>
          <button
            type="button"
            onClick={() => cancelTimer(timer.id)}
            className="text-sm text-muted"
          >
            Cancel
          </button>
        </section>
      ))}

      <section className="rounded-3xl border border-line bg-surface p-4">
        <label className="block text-sm">
          <span className="mb-1 block text-muted">Optional label</span>
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            className="w-full rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
          />
        </label>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {PRESETS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              onClick={() =>
                startMinutes(minutes, "prebolus", label || `${minutes} min wait`)
              }
              className="rounded-2xl bg-accent px-3 py-3 text-sm font-semibold text-accent-fg"
            >
              {minutes} min
            </button>
          ))}
        </div>

        <div className="mt-3 flex gap-2">
          <input
            type="number"
            min={1}
            value={customMinutes}
            onChange={(event) => setCustomMinutes(event.target.value)}
            className="w-24 rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
            aria-label="Custom minutes"
          />
          <button
            type="button"
            onClick={() =>
              startMinutes(
                Number(customMinutes) || 1,
                "prebolus",
                label || "Custom wait",
              )
            }
            className="flex-1 rounded-xl border border-line px-3 py-2 text-sm font-semibold"
          >
            Start custom
          </button>
        </div>
      </section>

      <button
        type="button"
        onClick={() =>
          startMinutes(15, "rescue", "15-Min Low Rescue Timer")
        }
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-semibold"
      >
        <TimerReset className="h-4 w-4" />
        15-Min Low Rescue Timer
      </button>

      <button
        type="button"
        onClick={() => void enableNotifications()}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-sm"
      >
        <Bell className="h-4 w-4" />
        {settings.notificationsEnabled
          ? "Notifications enabled"
          : "Enable timer notifications"}
      </button>
      {permissionNote ? (
        <p className="text-center text-xs text-muted">{permissionNote}</p>
      ) : null}
    </div>
  );
}
