"use client";

import { useState } from "react";
import { CalendarPlus, RefreshCw } from "lucide-react";
import { useApp } from "@/components/providers";
import { downloadText } from "@/lib/csv";
import { formatRemaining, formatWhen, toDateTimeInput } from "@/lib/format";
import {
  DEFAULT_SITE_DAYS,
  MAX_SITE_DAYS,
  siteDueAt,
  siteReminderIcs,
} from "@/lib/site-reminder";

const DAY_OPTIONS = Array.from({ length: MAX_SITE_DAYS }, (_, index) => index + 1);

export function SiteReminderCard() {
  const { site, setSite, now } = useApp();
  const [draftDays, setDraftDays] = useState(DEFAULT_SITE_DAYS);
  const [confirmOff, setConfirmOff] = useState(false);

  const days = site?.intervalDays ?? draftDays;
  const dueAt = site ? siteDueAt(site) : null;
  const overdue = dueAt !== null && now > 0 && dueAt <= now;

  return (
    <section className="rounded-3xl border border-line bg-surface p-4">
      <h2 className="text-base font-semibold">Site replacement reminder</h2>

      {site && dueAt !== null ? (
        <div className="mt-2">
          <p className="text-lg font-semibold">
            {overdue
              ? `Overdue by ${formatRemaining(now - dueAt)}`
              : `Due in ${formatRemaining(dueAt - now)}`}
          </p>
          <p className="text-sm text-muted">{formatWhen(dueAt)}</p>
        </div>
      ) : (
        <p className="mt-2 text-sm leading-6 text-muted">
          Get a reminder when your infusion set, pod or sensor site is due to be
          changed.
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block text-sm">
          <span className="mb-1 block text-muted">Change every</span>
          <select
            value={days}
            onChange={(event) => {
              const next = Number(event.target.value);
              setDraftDays(next);
              if (site) setSite({ changedAt: site.changedAt, intervalDays: next });
            }}
            className="w-full rounded-xl border border-line bg-background px-3 py-2"
          >
            {DAY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option} {option === 1 ? "day" : "days"}
              </option>
            ))}
          </select>
        </label>
        {site ? (
          <label className="block text-sm">
            <span className="mb-1 block text-muted">Last changed</span>
            <input
              type="datetime-local"
              value={toDateTimeInput(site.changedAt)}
              max={now > 0 ? toDateTimeInput(now) : undefined}
              onChange={(event) => {
                const changedAt = new Date(event.target.value).getTime();
                if (Number.isNaN(changedAt) || changedAt > Date.now()) return;
                setSite({ changedAt, intervalDays: site.intervalDays });
              }}
              className="w-full min-w-0 rounded-xl border border-line bg-background px-2 py-2"
            />
          </label>
        ) : null}
      </div>
      <p className="mt-2 text-xs leading-5 text-muted">
        Use the interval in your device&apos;s instructions or from your care team.
      </p>

      <button
        type="button"
        onClick={() => {
          setConfirmOff(false);
          setSite({ changedAt: Date.now(), intervalDays: days });
        }}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-accent-fg"
      >
        <RefreshCw className="h-4 w-4" />I changed my site now
      </button>

      {site && dueAt !== null ? (
        <>
          {!overdue ? (
            <>
              <button
                type="button"
                onClick={() =>
                  downloadText(
                    "t1cue-site-change.ics",
                    siteReminderIcs(dueAt, Date.now()),
                    "text/calendar",
                  )
                }
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3 text-sm font-semibold"
              >
                <CalendarPlus className="h-4 w-4" />
                Add to my calendar
              </button>
              <p className="mt-2 text-xs leading-5 text-muted">
                T1Cue can only alert you while it&apos;s open. A calendar event can
                alert you any time. After adding it, check that its alert is on,
                and add it again if you change the date.
              </p>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => {
              if (confirmOff) setSite(null);
              setConfirmOff(!confirmOff);
            }}
            className="mt-3 text-sm text-muted underline"
          >
            {confirmOff ? "Tap again to turn it off" : "Turn off reminder"}
          </button>
        </>
      ) : null}
    </section>
  );
}
