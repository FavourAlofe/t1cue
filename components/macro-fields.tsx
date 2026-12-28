"use client";

import { MACRO_FIELDS } from "@/lib/macros";
import type { Macros } from "@/lib/types";

export function MacroFields({
  value,
  onChange,
}: {
  value: Macros;
  onChange: (next: Macros) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {MACRO_FIELDS.map((field) => (
        <label key={field.key} className="block text-sm">
          <span className="mb-1 block text-muted">
            {field.label} ({field.unit})
          </span>
          <input
            type="number"
            min={0}
            step="0.1"
            inputMode="decimal"
            value={value[field.key]}
            onChange={(event) =>
              onChange({
                ...value,
                [field.key]: Number(event.target.value),
              })
            }
            className="w-full rounded-xl border border-line bg-background px-3 py-2 text-foreground outline-none focus:border-accent"
          />
        </label>
      ))}
    </div>
  );
}
