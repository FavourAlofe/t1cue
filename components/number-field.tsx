"use client";

import { useState } from "react";
import { readMacro } from "@/lib/macros";
import type { MacroValue } from "@/lib/types";

/** Keeps what is being typed (such as "1.") as is. A blank field means unknown. */
export function NumberField({
  value,
  onChange,
  placeholder = "Unknown",
}: {
  value: MacroValue;
  onChange: (next: MacroValue) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      type="number"
      min={0}
      step="any"
      inputMode="decimal"
      placeholder={placeholder}
      value={draft ?? value ?? ""}
      onChange={(event) => {
        setDraft(event.target.value);
        onChange(readMacro(event.target.value));
      }}
      onBlur={() => setDraft(null)}
      className="w-full rounded-xl border border-line bg-background px-3 py-2 text-foreground outline-none focus:border-accent"
    />
  );
}
