import type { SiteReminder } from "./types";

export const DEFAULT_SITE_DAYS = 3;
export const MAX_SITE_DAYS = 14;

export function parseSiteReminder(value: unknown): SiteReminder | null {
  if (value === null || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const { changedAt, intervalDays, alertedFor } = record;
  if (typeof changedAt !== "number" || !Number.isFinite(changedAt)) return null;
  if (
    typeof intervalDays !== "number" ||
    !Number.isInteger(intervalDays) ||
    intervalDays < 1 ||
    intervalDays > MAX_SITE_DAYS
  ) {
    return null;
  }
  return {
    changedAt,
    intervalDays,
    alertedFor: typeof alertedFor === "number" ? alertedFor : undefined,
  };
}

/** Same clock time N calendar days later, so a clock change does not shift it. */
export function siteDueAt(reminder: SiteReminder): number {
  const due = new Date(reminder.changedAt);
  due.setDate(due.getDate() + reminder.intervalDays);
  return due.getTime();
}

export function siteAlertDue(reminder: SiteReminder | null, now: number): boolean {
  if (!reminder) return false;
  const due = siteDueAt(reminder);
  return due <= now && reminder.alertedFor !== due;
}

function icsStamp(ts: number) {
  return new Date(ts).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** A calendar event, so the phone itself can alert even when T1Cue is closed. */
export function siteReminderIcs(dueAt: number, now: number): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//T1Cue//Site reminder//EN",
    "BEGIN:VEVENT",
    `UID:site-${dueAt}@t1cue`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${icsStamp(dueAt)}`,
    `DTEND:${icsStamp(dueAt + 15 * 60 * 1000)}`,
    "SUMMARY:T1Cue: site change due",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Site change due",
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
