import type { ActiveTimer, LastWait, TimerKind, TimerView } from "./types";

export const MAX_TIMER_MINUTES = 240;

/** How long the chime repeats after a timer ends, unless it is dismissed first. */
const RING_MS: Record<TimerKind, number> = {
  rescue: 10 * 60 * 1000,
  prebolus: 20 * 1000,
  digestion: 20 * 1000,
};

const WAIT_MATCH_MS = 3 * 60 * 60 * 1000;

export const TIMER_KIND_LABEL: Record<TimerKind, string> = {
  rescue: "Low rescue timer",
  prebolus: "Pre-bolus countdown",
  digestion: "Digestion check-in",
};

export function parseMinutes(text: string): number | null {
  const minutes = Number(text);
  if (text.trim() === "" || !Number.isFinite(minutes)) return null;
  if (minutes < 1 || minutes > MAX_TIMER_MINUTES) return null;
  return minutes;
}

/** The clock updates a few times a second, so cap it at the full duration. */
export function remainingMs(timer: ActiveTimer, now: number): number {
  return Math.min(timer.durationMs, Math.max(0, timer.endTimestamp - now));
}

/** Every finished timer that has not been announced yet. */
export function dueTimers(timers: ActiveTimer[], now: number): ActiveTimer[] {
  return timers.filter(
    (timer) => timer.endTimestamp <= now && timer.alertedAt === undefined,
  );
}

export function isRinging(timer: ActiveTimer, now: number): boolean {
  if (timer.alertedAt === undefined) return false;
  const elapsed = now - timer.alertedAt;
  return elapsed >= 0 && elapsed < RING_MS[timer.kind];
}

/** Running timers, with a low rescue timer always first, then the soonest to end. */
export function sortRunning(timers: TimerView[]): TimerView[] {
  return timers
    .filter((timer) => !timer.completed)
    .sort((a, b) => {
      if (a.kind !== b.kind) {
        if (a.kind === "rescue") return -1;
        if (b.kind === "rescue") return 1;
      }
      return a.endTimestamp - b.endTimestamp;
    });
}

export function cueText(kind: TimerKind): { title: string; body: string } {
  if (kind === "rescue") {
    return {
      title: "Time to recheck your glucose",
      body: "Your 15-minute low rescue timer has finished. Follow your own care plan.",
    };
  }
  if (kind === "digestion") {
    return {
      title: "Digestion check-in",
      body: "Your check-in timer has finished.",
    };
  }
  return { title: "Your wait timer has finished", body: "Your chosen wait time is up." };
}

/** The last wait, if it is recent enough to belong to a meal saved now. */
export function matchingWait(wait: LastWait | null, now: number): LastWait | null {
  if (!wait || now <= 0) return null;
  const age = now - wait.startedAt;
  return age >= 0 && age <= WAIT_MATCH_MS ? wait : null;
}
