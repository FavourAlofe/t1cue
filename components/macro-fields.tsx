"use client";

import { NumberField } from "@/components/number-field";
import { deriveNetCarbs, MACRO_FIELDS } from "@/lib/macros";
import type { Macros } from "@/lib/types";

export function MacroFields({
  value,
  onChange,
  placeholder,
}: {
  value: Macros;
  onChange: (next: Macros) => void;
  placeholder?: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {MACRO_FIELDS.map((field) => (
        <label key={field.key} className="block text-sm">
          <span className="mb-1 block text-muted">
            {field.label} ({field.unit})
          </span>
          <NumberField
            value={value[field.key]}
            placeholder={placeholder}
            onChange={(amount) => {
              const next = { ...value, [field.key]: amount };
              if (field.key === "carbsG" || field.key === "fiberG") {
                next.netCarbsG = deriveNetCarbs(next.carbsG, next.fiberG);
              }
              onChange(next);
            }}
          />
        </label>
      ))}
    </div>
  );
}
