import type { GoalsState, Lang, MealEntry } from "../types";

export type Backup = { app: "EatLog"; schemaVersion: 1; exportedAt: string; meals: MealEntry[]; goals: GoalsState };
export const MAX_BACKUP_BYTES = 2_000_000;

export function createBackup(meals: MealEntry[], goals: GoalsState): string {
  return JSON.stringify({ app: "EatLog", schemaVersion: 1, exportedAt: new Date().toISOString(), meals, goals } satisfies Backup, null, 2);
}

export function parseBackup(text: string): Backup {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) throw new Error("Backup too large");
  const raw = JSON.parse(text);
  if (!raw || raw.app !== "EatLog" || raw.schemaVersion !== 1 || !Array.isArray(raw.meals) || raw.meals.length > 10_000) throw new Error("Invalid backup");
  const ids = new Set<string>();
  const meals = raw.meals.map((meal: unknown) => {
    if (!meal || typeof meal !== "object") throw new Error("Invalid meal");
    const entry = meal as Record<string, unknown>;
    if (typeof entry.id !== "string" || !entry.id || entry.id.length > 128 || ids.has(entry.id) ||
        typeof entry.ts !== "number" || !Number.isFinite(entry.ts) || entry.ts <= 0 || !Number.isFinite(new Date(entry.ts).getTime()) ||
        typeof entry.note !== "string" || entry.note.length > 10_000 || typeof entry.isSnack !== "boolean") throw new Error("Invalid meal");
    ids.add(entry.id);
    return { id: entry.id, ts: entry.ts, note: entry.note, isSnack: entry.isSnack } as MealEntry;
  });
  const goal = (value: unknown) => value === null || (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 12);
  if (!raw.goals || !goal(raw.goals.mealsPerDay) || !goal(raw.goals.maxSnacksPerDay)) throw new Error("Invalid goals");
  return {
    app: "EatLog", schemaVersion: 1,
    exportedAt: typeof raw.exportedAt === "string" ? raw.exportedAt : "",
    meals,
    goals: { mealsPerDay: raw.goals.mealsPerDay, maxSnacksPerDay: raw.goals.maxSnacksPerDay }
  };
}

export function mergeMeals(current: MealEntry[], incoming: MealEntry[]) {
  const merged = new Map(incoming.map((meal) => [meal.id, meal]));
  for (const meal of current) merged.set(meal.id, meal);
  return [...merged.values()].sort((a, b) => a.ts - b.ts);
}

function csvCell(raw: string) {
  const value = /^[=+@\-\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${value.replace(/"/g, '""')}"`;
}

export function createMealCSV(meals: MealEntry[], lang: Lang) {
  const header = ["day_key", "date", "time", "type", "note"];
  const rows = meals.map((meal) => {
    const date = new Date(meal.ts);
    return [
      `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`,
      date.toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US", { year: "numeric", month: "2-digit", day: "2-digit" }),
      date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }),
      meal.isSnack ? "snack" : "meal", meal.note
    ];
  });
  return "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
}
