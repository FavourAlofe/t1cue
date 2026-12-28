"use client";

import { useState } from "react";
import Link from "next/link";
import { MacroFields } from "@/components/macro-fields";
import { useApp } from "@/components/providers";
import { downloadText, mealsToCsv } from "@/lib/csv";
import { localDateStamp } from "@/lib/format";
import { VISION_PROVIDER } from "@/lib/legal";
import {
  notificationMessage,
  requestNotificationPermission,
} from "@/lib/notifications";
import type { ThemePreference } from "@/lib/types";

const THEMES: ThemePreference[] = ["system", "light", "dark"];

export default function SettingsPage() {
  const { meals, settings, updateSettings, wipeLocalData } = useApp();
  const [note, setNote] = useState("");
  const [confirmWipe, setConfirmWipe] = useState(false);

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-line bg-surface p-4">
        <h2 className="text-base font-semibold">Appearance</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {THEMES.map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => updateSettings({ theme })}
              className={`rounded-xl px-3 py-2 text-sm capitalize ${
                settings.theme === theme
                  ? "bg-accent text-accent-fg"
                  : "border border-line"
              }`}
            >
              {theme}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-4">
        <h2 className="text-base font-semibold">Daily targets</h2>
        <p className="mt-1 text-sm text-muted">
          Stored only on this device. Example numbers, not advice: set
          your own, or clear a field for no target.
        </p>
        <div className="mt-3">
          <MacroFields
            value={settings.targets}
            onChange={(targets) =>
              updateSettings({ targets })
            }
            placeholder="No target"
          />
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-4">
        <h2 className="text-base font-semibold">Notifications</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Chimes and notifications only work while T1Cue is open. Phones can
          pause it when locked, so set a phone alarm for anything important.
        </p>
        <button
          type="button"
          onClick={async () => {
            const result = await requestNotificationPermission();
            updateSettings({ notificationsEnabled: result === "granted" });
            setNote(notificationMessage(result));
          }}
          className="mt-3 rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-fg"
        >
          {settings.notificationsEnabled
            ? "Notifications enabled"
            : "Enable notifications"}
        </button>
        {note ? (
          <p role="status" className="mt-2 text-sm leading-6 text-muted">
            {note}
          </p>
        ) : null}
      </section>

      <section className="rounded-3xl border border-line bg-surface p-4">
        <h2 className="text-base font-semibold">Export</h2>
        <p className="mt-1 text-sm text-muted">
          Download meal and timing logs as CSV for your own records or clinic
          visits.
        </p>
        <button
          type="button"
          onClick={() =>
            downloadText(
              `t1cue-logs-${localDateStamp(new Date())}.csv`,
              mealsToCsv(meals),
              "text/csv",
            )
          }
          className="mt-3 rounded-xl border border-line px-3 py-2 text-sm font-semibold"
        >
          Download CSV
        </button>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-4">
        <h2 className="text-base font-semibold">Privacy</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
          <li>Meal logs, timers, and targets stay in this browser.</li>
          <li>This app does not keep health logs on a T1Cue server.</li>
          <li>
            Meal photos go to {VISION_PROVIDER} only if you agree. Food searches
            go to USDA FoodData Central and Open Food Facts.
          </li>
          <li>
            Your logs aren&apos;t backed up. Clearing your browser data deletes
            them, so export a CSV if you need a copy.
          </li>
        </ul>
        <p className="mt-3 text-sm">
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          {" · "}
          <Link href="/terms" className="underline">
            Terms of Use
          </Link>
        </p>
        {settings.photoConsent ? (
          <button
            type="button"
            onClick={() => updateSettings({ photoConsent: false })}
            className="mt-3 block text-sm text-muted underline"
          >
            Withdraw photo consent
          </button>
        ) : null}
        {confirmWipe ? (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                wipeLocalData();
                setConfirmWipe(false);
              }}
              className="rounded-xl bg-red-700 px-3 py-2 text-sm font-semibold text-white"
            >
              Delete local data
            </button>
            <button
              type="button"
              onClick={() => setConfirmWipe(false)}
              className="rounded-xl border border-line px-3 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="mt-3 text-sm text-muted underline"
          >
            Clear data on this device
          </button>
        )}
      </section>
    </div>
  );
}
