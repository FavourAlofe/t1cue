"use client";

import { useState } from "react";
import { MacroFields } from "@/components/macro-fields";
import { useApp } from "@/components/providers";
import { downloadCsv, mealsToCsv } from "@/lib/csv";
import { normalizeMacros } from "@/lib/macros";
import { requestNotificationPermission } from "@/lib/notifications";
import type { ThemePreference } from "@/lib/types";

const THEMES: ThemePreference[] = ["system", "light", "dark"];

export default function SettingsPage() {
  const { meals, settings, updateSettings, wipeLocalData } = useApp();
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
          Stored only on this device. Used by the Daily Macro Ledger.
        </p>
        <div className="mt-3">
          <MacroFields
            value={settings.targets}
            onChange={(targets) =>
              updateSettings({ targets: normalizeMacros(targets) })
            }
          />
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-4">
        <h2 className="text-base font-semibold">Notifications</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Timer cues can chime in this tab and send a browser notification if
          you allow it.
        </p>
        <button
          type="button"
          onClick={async () => {
            const permission = await requestNotificationPermission();
            updateSettings({ notificationsEnabled: permission === "granted" });
          }}
          className="mt-3 rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-fg"
        >
          {settings.notificationsEnabled
            ? "Notifications enabled"
            : "Enable notifications"}
        </button>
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
            downloadCsv(
              `t1cue-logs-${new Date().toISOString().slice(0, 10)}.csv`,
              mealsToCsv(meals),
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
            Photo estimates send a compressed image to the vision API you
            configure. Search queries go to USDA FoodData Central and Open Food
            Facts.
          </li>
          <li>API keys stay in server environment variables, never in the UI.</li>
        </ul>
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
            className="mt-3 text-sm text-muted"
          >
            Clear data on this device
          </button>
        )}
      </section>
    </div>
  );
}
