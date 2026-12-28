"use client";

import { useState } from "react";
import { Bell, TimerReset } from "lucide-react";
import { useApp } from "@/components/providers";
import { SiteReminderCard } from "@/components/site-reminder-card";
import { unlockAudio } from "@/lib/audio";
import { formatClock } from "@/lib/format";
import {
  notificationMessage,
  requestNotificationPermission,
} from "@/lib/notifications";
import {
  MAX_TIMER_MINUTES,
  parseMinutes,
  remainingMs,
  sortRunning,
  TIMER_KIND_LABEL,
} from "@/lib/timers";

const PRESETS = [5, 15, 20];
const RESCUE_LABEL = "15-Min Low Rescue Timer";

type Draft = { kind: "prebolus" | "rescue"; minutes: number; label: string };

export default function TimerPage() {
  const { timers, now, startTimer, cancelTimer, settings, updateSettings } = useApp();
  const [customMinutes, setCustomMinutes] = useState("12");
  const [label, setLabel] = useState("Just Bolused — Waiting to Eat");
  const [note, setNote] = useState("");
  const [customError, setCustomError] = useState("");
  const [pending, setPending] = useState<Draft | null>(null);

  const running = sortRunning(timers);
  const main = running[0];
  const others = running.slice(1);
  const clash = pending ? running.find((timer) => timer.kind === pending.kind) : undefined;

  const start = (draft: Draft) => {
    startTimer({
      kind: draft.kind,
      label: draft.label,
      durationMs: draft.minutes * 60 * 1000,
    });
    setPending(null);
  };

  const requestStart = (draft: Draft) => {
    if (running.some((timer) => timer.kind === draft.kind)) setPending(draft);
    else start(draft);
  };

  const startCustom = () => {
    const minutes = parseMinutes(customMinutes);
    if (minutes === null) {
      setCustomError(`Enter 1 to ${MAX_TIMER_MINUTES} minutes.`);
      return;
    }
    setCustomError("");
    requestStart({ kind: "prebolus", minutes, label: label.trim() || "Custom wait" });
  };

  const enableNotifications = async () => {
    unlockAudio();
    const result = await requestNotificationPermission();
    updateSettings({ notificationsEnabled: result === "granted" });
    setNote(notificationMessage(result));
  };

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">
          {main ? TIMER_KIND_LABEL[main.kind] : "Pre-bolus countdown"}
        </p>
        <p className="mt-2 font-mono text-6xl font-semibold tracking-tight" role="timer">
          {main ? formatClock(remainingMs(main, now)) : "00:00"}
        </p>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="min-w-0 break-words text-sm text-muted">
            {main?.label ?? "Start a timer with the wait time from your own care plan."}
          </p>
          {main ? (
            <button
              type="button"
              onClick={() => cancelTimer(main.id)}
              className="shrink-0 rounded-xl border border-line px-3 py-2 text-sm"
            >
              Cancel
            </button>
          ) : null}
        </div>
        {main ? (
          <p className="mt-3 rounded-2xl bg-accent-soft px-3 py-2 text-sm leading-6">
            Keep T1Cue open and your screen on. Phones can pause this timer when
            locked, so set a phone alarm too.
          </p>
        ) : null}
      </section>

      {pending && clash ? (
        <section
          role="alertdialog"
          aria-label="Replace running timer"
          className="rounded-3xl border border-accent bg-surface p-4"
        >
          <p className="font-semibold">Replace the running timer?</p>
          <p className="mt-1 text-sm text-muted">
            {formatClock(remainingMs(clash, now))} is left. The new timer is{" "}
            {pending.minutes} min.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setPending(null)}
              className="flex-1 rounded-xl bg-accent px-3 py-3 text-sm font-semibold text-accent-fg"
            >
              Keep current
            </button>
            <button
              type="button"
              onClick={() => start(pending)}
              className="flex-1 rounded-xl border border-line px-3 py-3 text-sm font-semibold"
            >
              Replace
            </button>
          </div>
        </section>
      ) : null}

      {others.map((timer) => (
        <section
          key={timer.id}
          className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3"
        >
          <div className="min-w-0">
            <p className="break-words text-sm font-medium">{timer.label}</p>
            <p className="font-mono text-lg">{formatClock(remainingMs(timer, now))}</p>
          </div>
          <button
            type="button"
            onClick={() => cancelTimer(timer.id)}
            className="shrink-0 rounded-xl border border-line px-3 py-2 text-sm"
          >
            Cancel
          </button>
        </section>
      ))}

      <button
        type="button"
        onClick={() => requestStart({ kind: "rescue", minutes: 15, label: RESCUE_LABEL })}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-700 bg-surface px-4 py-4 text-sm font-semibold text-red-700 dark:border-red-400 dark:text-red-300"
      >
        <TimerReset className="h-4 w-4" />
        {RESCUE_LABEL}
      </button>

      <section className="rounded-3xl border border-line bg-surface p-4">
        <label className="block text-sm">
          <span className="mb-1 block text-muted">Optional label</span>
          <input
            value={label}
            maxLength={80}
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
                requestStart({
                  kind: "prebolus",
                  minutes,
                  label: label.trim() || `${minutes} min wait`,
                })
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
            max={MAX_TIMER_MINUTES}
            value={customMinutes}
            onChange={(event) => setCustomMinutes(event.target.value)}
            className="w-24 rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-accent"
            aria-label="Custom minutes"
          />
          <button
            type="button"
            onClick={startCustom}
            className="flex-1 rounded-xl border border-line px-3 py-2 text-sm font-semibold"
          >
            Start custom
          </button>
        </div>
        {customError ? (
          <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
            {customError}
          </p>
        ) : null}
      </section>

      <SiteReminderCard />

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
      {note ? (
        <p role="status" className="text-center text-xs leading-5 text-muted">
          {note}
        </p>
      ) : null}
    </div>
  );
}
