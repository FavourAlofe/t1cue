export type ThemePreference = "system" | "light" | "dark";

export type MealSource = "ai" | "search" | "manual";

export type MealCategory =
  | "Breakfast"
  | "Lunch"
  | "Dinner"
  | "Snack"
  | "Other";

export type OutcomeTag = "Smooth" | "Spiked" | "Dropped Early";

export type TimerKind = "prebolus" | "rescue" | "digestion";

export type Confidence = "high" | "medium" | "low";

/** `null` means "unknown". Never show or total an unknown value as 0. */
export type MacroValue = number | null;

export type Macros = {
  carbsG: MacroValue;
  sugarG: MacroValue;
  fiberG: MacroValue;
  netCarbsG: MacroValue;
  proteinG: MacroValue;
  fatG: MacroValue;
  calories: MacroValue;
};

export type FoodItem = {
  name: string;
  portion?: string;
} & Macros;

export type MealLog = {
  id: string;
  createdAt: number;
  name: string;
  category: MealCategory;
  source: MealSource;
  items?: FoodItem[];
  confidence?: Confidence;
  waitMinutes?: number;
  outcome?: OutcomeTag;
  notes?: string;
} & Macros;

export type ActiveTimer = {
  id: string;
  kind: TimerKind;
  label: string;
  durationMs: number;
  startedAt: number;
  endTimestamp: number;
  /** When the finish alert first fired. Stops it replaying after a reload. */
  alertedAt?: number;
};

export type TimerView = ActiveTimer & { completed: boolean };

/** The latest pre-bolus wait, offered when the next meal is saved. */
export type LastWait = {
  timerId: string;
  startedAt: number;
  minutes: number;
};

export type SiteReminder = {
  changedAt: number;
  intervalDays: number;
  /** The due time that was already announced, so it is announced once. */
  alertedFor?: number;
};

export type DailyTargets = Macros;

export type Settings = {
  theme: ThemePreference;
  targets: DailyTargets;
  notificationsEnabled: boolean;
  /** The person agreed to send meal photos to the vision provider. */
  photoConsent: boolean;
};

export type VisionEstimate = {
  items: FoodItem[];
  totals: Macros;
  confidence: Confidence;
  notes?: string;
};

export type NutritionHit = {
  id: string;
  name: string;
  brand?: string;
  source: "usda" | "off";
  servingLabel: string;
  per100g: Macros;
};
