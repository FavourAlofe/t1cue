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

export type Macros = {
  carbsG: number;
  sugarG: number;
  fiberG: number;
  netCarbsG: number;
  proteinG: number;
  fatG: number;
  calories: number;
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
  completed: boolean;
  notified: boolean;
};

export type DailyTargets = Macros;

export type Settings = {
  theme: ThemePreference;
  targets: DailyTargets;
  notificationsEnabled: boolean;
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
