"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Moon,
  Settings,
  Sun,
  Timer,
  Utensils,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { TimerAlerts } from "@/components/timer-alerts";
import { DISCLAIMER, GITHUB_PROFILE_URL } from "@/lib/legal";
import type { ThemePreference } from "@/lib/types";

const NAV = [
  { href: "/", label: "Timer", icon: Timer },
  { href: "/meals", label: "Meals", icon: Utensils },
  { href: "/journal", label: "Journal", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings },
];

const THEME_CYCLE: ThemePreference[] = ["system", "light", "dark"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { hydrated, onboarded, completeOnboarding, settings, updateSettings } =
    useApp();

  // The policies must stay readable before anyone agrees to them.
  const readingPolicy = pathname === "/privacy" || pathname === "/terms";

  const cycleTheme = () => {
    const index = THEME_CYCLE.indexOf(settings.theme);
    const next = THEME_CYCLE[(index + 1) % THEME_CYCLE.length];
    updateSettings({ theme: next });
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pb-36 pt-4">
      <header className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
            T1Cue
          </p>
          <h1 className="text-xl font-semibold tracking-tight">
            Timing & meal journal
          </h1>
        </div>
        <button
          type="button"
          onClick={cycleTheme}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-foreground"
          aria-label={`Theme: ${settings.theme}. Click to change.`}
        >
          {settings.theme === "dark" ? (
            <Moon className="h-4 w-4" />
          ) : (
            <Sun className="h-4 w-4" />
          )}
        </button>
      </header>

      <main className="flex-1">
        <TimerAlerts />
        {children}
      </main>

      <footer className="mt-8 pb-2 text-center text-xs leading-5 text-muted">
        <p>{DISCLAIMER}</p>
        <p className="mt-1">
          <Link href="/privacy" className="underline">
            Privacy
          </Link>
          {" · "}
          <Link href="/terms" className="underline">
            Terms
          </Link>
        </p>
        <p className="mt-1">
          Made by{" "}
          <a
            href={GITHUB_PROFILE_URL}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            FavourAlofe
          </a>
        </p>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto grid max-w-lg grid-cols-4 px-2 py-2">
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs ${
                  active ? "text-accent" : "text-muted"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {hydrated && !onboarded && !readingPolicy ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
            className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border border-line bg-surface p-5 shadow-xl"
          >
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
              Welcome
            </p>
            <h2 id="welcome-title" className="mt-2 text-2xl font-semibold">
              A private meal timer
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              T1Cue helps you time meals, estimate macros, and journal wait
              windows. Your logs stay in this browser. Food searches, and photos if
              you choose to use them, are sent to outside services to look up
              nutrition.
            </p>
            <p className="mt-3 rounded-2xl bg-accent-soft px-3 py-2 text-sm leading-6 text-foreground">
              {DISCLAIMER} Timers can fail, so keep a phone alarm as a backup. In
              an emergency, call 911 or your local emergency number.
            </p>
            <p className="mt-3 text-sm leading-6 text-muted">
              By continuing you agree to the{" "}
              <Link href="/terms" className="underline">
                Terms of Use
              </Link>{" "}
              and have read the{" "}
              <Link href="/privacy" className="underline">
                Privacy Policy
              </Link>
              .
            </p>
            <button
              type="button"
              onClick={completeOnboarding}
              className="mt-5 w-full rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-accent-fg"
            >
              Agree and continue
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
