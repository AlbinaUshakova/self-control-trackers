import { readStoredValue, writeStoredValue } from "./persistence";
import { DEFAULT_GOALS, LANG_KEY, STORAGE_KEY_GOALS, STORAGE_KEY_MEALS, STORAGE_KEY_UPDATE_NOTICE_VERSION, STORAGE_KEY_WELCOME_NOTICE_SEEN } from "./constants";
import type { GoalsState, Lang, MealEntry } from "../types";

function safeParse<T>(value: null | string, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function loadMeals() {
  const raw = safeParse<unknown>(readStoredValue(STORAGE_KEY_MEALS), []);
  return Array.isArray(raw) ? raw as MealEntry[] : [];
}

export function saveMeals(meals: MealEntry[]) {
  writeStoredValue(STORAGE_KEY_MEALS, JSON.stringify(meals));
}

export function loadGoals() {
  const parsed = safeParse<unknown>(readStoredValue(STORAGE_KEY_GOALS), {});
  const raw = parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : {};
  const mealsPerDay = raw.mealsPerDay === null || typeof raw.mealsPerDay === "number"
    ? raw.mealsPerDay
    : (typeof raw.minMealsPerDay === "number" && raw.minMealsPerDay === raw.maxMealsPerDay)
      ? raw.minMealsPerDay
      : typeof raw.maxMealsPerDay === "number"
        ? raw.maxMealsPerDay
        : typeof raw.minMealsPerDay === "number"
          ? raw.minMealsPerDay
          : DEFAULT_GOALS.mealsPerDay;

  return {
    mealsPerDay,
    maxSnacksPerDay: raw.maxSnacksPerDay === null || typeof raw.maxSnacksPerDay === "number" ? raw.maxSnacksPerDay : DEFAULT_GOALS.maxSnacksPerDay
  };
}

export function saveGoals(goals: GoalsState) {
  writeStoredValue(STORAGE_KEY_GOALS, JSON.stringify(goals));
}

export function detectBrowserLang(): Lang {
  const candidates = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language];
  return candidates.some((item) => item.toLowerCase().startsWith("ru")) ? "ru" : "en";
}

export function loadLang(): Lang {
  const raw = readStoredValue(LANG_KEY);
  return raw === "ru" || raw === "en" ? raw : detectBrowserLang();
}

export function saveLang(lang: Lang) {
  writeStoredValue(LANG_KEY, lang);
}

export function isWelcomeSeen() {
  return readStoredValue(STORAGE_KEY_WELCOME_NOTICE_SEEN) === "1";
}

export function markWelcomeSeen() {
  writeStoredValue(STORAGE_KEY_WELCOME_NOTICE_SEEN, "1");
}

export function shouldShowUpdateNotice(currentVersion: string) {
  return readStoredValue(STORAGE_KEY_UPDATE_NOTICE_VERSION) !== currentVersion;
}

export function markUpdateNoticeSeen(version: string) {
  writeStoredValue(STORAGE_KEY_UPDATE_NOTICE_VERSION, version);
}
