"use client";

import { useApp } from "@/components/providers";
import { siteDueAt } from "@/lib/site-reminder";
import { cueText } from "@/lib/timers";

/** Finished timers, shown on every page until dismissed. */
export function TimerAlerts() {
  const { timers, site, now, dismissTimer, startTimer } = useApp();
  const finished = timers.filter((timer) => timer.completed);
  const siteDue = site !== null && now > 0 && siteDueAt(site) <= now;

  if (finished.length === 0 && !siteDue) return null;

  return (
    <div className="mb-4 space-y-3" role="alert">
      {finished.map((timer) => {
        const cue = cueText(timer.kind);
        const urgent = timer.kind === "rescue";
        const minutesAgo = Math.floor((now - timer.endTimestamp) / 60_000);
        return (
          <section
            key={timer.id}
            className={`rounded-3xl border p-4 ${
              urgent
                ? "border-red-700 bg-red-700 text-white"
                : "border-accent/40 bg-accent-soft"
            }`}
          >
            <p className={urgent ? "text-xl font-semibold" : "font-semibold"}>
              {cue.title}
            </p>
            <p className="mt-1 text-sm leading-6">
              {cue.body}
              {minutesAgo >= 1 ? ` It ended ${minutesAgo} min ago.` : ""}
            </p>
            {!urgent ? <p className="text-sm text-muted">{timer.label}</p> : null}
            {urgent ? (
              <p className="mt-1 text-sm leading-6">
                If symptoms are severe or you can&apos;t treat this safely, call
                911 or your local emergency number.
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => dismissTimer(timer.id)}
                className={`rounded-xl px-4 py-3 text-sm font-semibold ${
                  urgent ? "bg-white text-red-800" : "bg-accent text-accent-fg"
                }`}
              >
                Dismiss
              </button>
              {urgent ? (
                <button
                  type="button"
                  onClick={() =>
                    startTimer({
                      kind: "rescue",
                      label: "15-Min Low Rescue Timer",
                      durationMs: 15 * 60 * 1000,
                    })
                  }
                  className="rounded-xl border border-white px-4 py-3 text-sm font-semibold"
                >
                  Start another 15 min
                </button>
              ) : null}
            </div>
          </section>
        );
      })}
      {siteDue ? (
        <p className="rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-50">
          Your site change reminder is due.
        </p>
      ) : null}
    </div>
  );
}
