import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  ChartNoAxesCombined,
  ChevronRight,
  Clock3,
  Cookie,
  Globe,
  Mic,
  MoonStar,
  Pencil,
  Plus,
  Salad,
  Square,
  Target,
  Trash2,
  Utensils,
  X
} from "lucide-react";
import { CHATGPT_TEMPORARY_CHAT_URL, CURRENT_UPDATE_NOTICE_VERSION, MEAL_NOTE_MAX_LENGTH } from "./lib/constants";
import { computeDailyStats, formatDateDMY, formatInterval, formatMealIntervalStat, formatNumberPerDay, formatTimeHM, formatTodayFeedTitle, getAllMealsSorted, getDayKey, getTodayMeals, pruneOldMeals, roundToHalfHour } from "./lib/date";
import { t } from "./lib/i18n";
import { getSpeechConstructor, startMealDictation } from "./lib/meal-dictation";
import type { MealDictation } from "./lib/meal-dictation";
import { isWelcomeSeen, loadGoals, loadLang, loadMeals, markUpdateNoticeSeen, markWelcomeSeen, saveGoals, saveLang, saveMeals, shouldShowUpdateNotice } from "./lib/storage";
import type { ConfirmState, DailyStats, GoalsState, Lang, MealEntry, PeriodKey, ToastState, ViewKey } from "./types";

function normalizeNumberish(value: null | number | string) {
  if (value == null || value === "") return null;
  const n = Number(String(value).replace(",", "."));
  return Number.isNaN(n) ? null : n;
}

function parseTimeInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const separated = /^(\d{1,2})\s*[:.,\- ]\s*(\d{2})$/.exec(trimmed);
  if (separated) {
    return { hh: Number(separated[1]), mm: Number(separated[2]) };
  }

  const digitsOnly = trimmed.replace(/\D/g, "");
  if (/^\d{3,4}$/.test(digitsOnly)) {
    const normalized = digitsOnly.length === 3 ? `0${digitsOnly}` : digitsOnly;
    return {
      hh: Number(normalized.slice(0, 2)),
      mm: Number(normalized.slice(2, 4))
    };
  }

  return null;
}

function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor((sorted.length - 1) / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid] + sorted[mid + 1]) / 2;
}

function getRoutineData(stats: DailyStats[]) {
  const eligibleDays = stats.filter((day) => day.avgInterval != null && day.sleepInterval != null);
  const recentDays = eligibleDays.slice(0, 7);
  const sleepIntervals = recentDays.map((day) => day.sleepInterval!);
  const dayIntervals = recentDays.map((day) => day.avgInterval!);
  return {
    days: recentDays.length,
    medianSleepInterval: median(sleepIntervals),
    medianDayInterval: median(dayIntervals)
  };
}

function buildNutritionPrompt(lang: Lang, foodLog: string) {
  const instruction = lang === "ru"
    ? "Оцени КБЖУ за день одной строкой: ≈ккал · Б/Ж/У (г). Без разбивки по продуктам. Если порции неизвестны — диапазон и одно уточнение. Затем 1–2 коротких совета по этому рациону."
    : "Estimate daily totals in one line: ≈kcal · P/F/C (g). No item breakdown. If portions are unknown, give ranges and ask one question. Then 1–2 brief suggestions based on this food log.";

  return `${instruction}\n\n${foodLog}`;
}

const statsBreakdownGridClass = "grid-cols-[minmax(58px,1.1fr)_minmax(0,0.8fr)_minmax(0,0.9fr)_minmax(0,1.2fr)_minmax(0,1fr)]";

function App() {
  const [lang, setLang] = useState<Lang>(() => loadLang());
  const [meals, setMeals] = useState<MealEntry[]>(() => pruneOldMeals(loadMeals()));
  const [goals, setGoals] = useState<GoalsState>(() => loadGoals());
  const [view, setView] = useState<ViewKey>("today");
  const [period, setPeriod] = useState<PeriodKey>("today");
  const [mealNote, setMealNote] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceStopping, setVoiceStopping] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const dictationRef = useRef<MealDictation | null>(null);
  const [toast, setToast] = useState<null | ToastState>(null);
  const [confirmState, setConfirmState] = useState<null | ConfirmState>(null);
  const [detailDay, setDetailDay] = useState<null | DailyStats>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [showUpdateNotice, setShowUpdateNotice] = useState(() => shouldShowUpdateNotice(CURRENT_UPDATE_NOTICE_VERSION));
  const [goalDraft, setGoalDraft] = useState({
    meals: goals.mealsPerDay == null ? "" : String(goals.mealsPerDay),
    maxSnacks: goals.maxSnacksPerDay == null ? "" : String(goals.maxSnacksPerDay)
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [view]);

  useEffect(() => {
    function cancelDictation() {
      dictationRef.current?.cancel();
      dictationRef.current = null;
      setIsListening(false);
      setVoiceStopping(false);
      setVoiceMessage("");
    }
    function handleVisibility() {
      if (document.hidden) cancelDictation();
    }
    cancelDictation();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      dictationRef.current?.cancel();
      dictationRef.current = null;
    };
  }, [view, lang]);

  useEffect(() => {
    saveLang(lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    saveMeals(meals);
  }, [meals]);

  useEffect(() => {
    const timer = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const todayMeals = useMemo(() => getTodayMeals(meals), [meals]);
  const allSorted = useMemo(() => getAllMealsSorted(meals), [meals]);
  const dailyStats = useMemo(() => computeDailyStats(meals), [meals]);
  const filteredStats = useMemo(() => {
    if (period === "today") {
      const todayKey = getDayKey(new Date());
      return dailyStats.filter((day) => day.key === todayKey);
    }
    const days = Number(period);
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return dailyStats.filter((day) => day.ts >= cutoff);
  }, [dailyStats, period]);

  const noteValid = mealNote.length <= MEAL_NOTE_MAX_LENGTH;
  const currentGoalValues = {
    meals: normalizeNumberish(goalDraft.meals),
    maxSnacks: normalizeNumberish(goalDraft.maxSnacks)
  };

  const routineData = useMemo(() => getRoutineData(dailyStats), [dailyStats]);

  const goalDirty = useMemo(() => {
    return (
      currentGoalValues.meals !== goals.mealsPerDay ||
      currentGoalValues.maxSnacks !== goals.maxSnacksPerDay
    );
  }, [currentGoalValues.maxSnacks, currentGoalValues.meals, goals]);

  const periodSummary = useMemo(() => {
    const daysCount = filteredStats.length;
    if (!daysCount) {
      return { meals: "0", snacks: "0", sleep: t(lang, "stats.notEnoughData"), interval: t(lang, "stats.notEnoughData") };
    }
    const totalMeals = filteredStats.reduce((sum, day) => sum + day.count, 0);
    const totalSnacks = filteredStats.reduce((sum, day) => sum + day.snacksCount, 0);
    const sleepIntervals = filteredStats.flatMap((day) => day.sleepInterval == null ? [] : [day.sleepInterval]);
    const avgIntervals = filteredStats.flatMap((day) => day.avgInterval == null ? [] : [day.avgInterval]);
    return {
      meals: formatNumberPerDay(totalMeals / daysCount),
      snacks: formatNumberPerDay(totalSnacks / daysCount),
      sleep: sleepIntervals.length ? formatInterval(sleepIntervals.reduce((a, b) => a + b, 0) / sleepIntervals.length, lang) : t(lang, "stats.notEnoughData"),
      interval: avgIntervals.length ? formatInterval(avgIntervals.reduce((a, b) => a + b, 0) / avgIntervals.length, lang) : t(lang, "stats.notEnoughData")
    };
  }, [filteredStats, lang]);

  const sinceLast = useMemo(() => {
    if (!allSorted.length) return "–";
    return formatInterval(Date.now() - allSorted[allSorted.length - 1].ts, lang);
  }, [allSorted, lang]);

  useEffect(() => {
    if (!isWelcomeSeen()) setShowInstallHelp(true);
  }, []);

  function persistGoals(next: GoalsState) {
    setGoals(next);
    saveGoals(next);
    setGoalDraft({
      meals: next.mealsPerDay == null ? "" : String(next.mealsPerDay),
      maxSnacks: next.maxSnacksPerDay == null ? "" : String(next.maxSnacksPerDay)
    });
  }

  function handleAddMeal() {
    if (!noteValid || isListening) return;
    const newMeal: MealEntry = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      ts: Date.now(),
      note: mealNote.trim(),
      isSnack: false
    };
    setMeals((current) => pruneOldMeals([...current, newMeal]));
    setMealNote("");
  }

  function toggleDictation() {
    if (isListening) {
      setVoiceStopping(true);
      dictationRef.current?.stop();
      return;
    }
    const Recognition = getSpeechConstructor();
    if (!Recognition) {
      setVoiceMessage(t(lang, "voice.unsupported"));
      return;
    }
    setVoiceMessage("");
    setVoiceStopping(false);
    setIsListening(true);
    try {
      dictationRef.current = startMealDictation(Recognition, {
        lang: lang === "ru" ? "ru-RU" : "en-US",
        text: mealNote,
        onText: setMealNote,
        onEnd: () => {
          dictationRef.current = null;
          setIsListening(false);
          setVoiceStopping(false);
        },
        onError: (error) => {
          const key = error === "not-allowed" || error === "service-not-allowed" ? "voice.permission"
            : error === "audio-capture" ? "voice.microphone"
            : error === "network" ? "voice.network"
            : error === "no-speech" ? "voice.noSpeech" : "voice.error";
          setVoiceMessage(t(lang, key));
        }
      });
    } catch {
      setIsListening(false);
      setVoiceMessage(t(lang, "voice.error"));
    }
  }

  function editMealDraft(value: string) {
    dictationRef.current?.cancel();
    dictationRef.current = null;
    setIsListening(false);
    setVoiceStopping(false);
    setVoiceMessage("");
    setMealNote(value);
  }

  function toggleSnack(id: string) {
    setMeals((current) => current.map((meal) => meal.id === id ? { ...meal, isSnack: !meal.isSnack } : meal));
  }

  function deleteMeal(id: string) {
    setConfirmState({
      title: t(lang, "confirm.deleteTitle"),
      body: t(lang, "confirm.delete"),
      confirmText: t(lang, "confirm.ok"),
      danger: true,
      onConfirm: () => {
        setMeals((current) => current.filter((meal) => meal.id !== id));
        setConfirmState(null);
      }
    });
  }

  function editMealNote(id: string) {
    const next = window.prompt(t(lang, "textarea.label"), meals.find((meal) => meal.id === id)?.note ?? "");
    if (next == null) return;
    setMeals((current) => current.map((meal) => meal.id === id ? { ...meal, note: next.trim() } : meal));
  }

  function editMealTime(id: string) {
    const currentMeal = meals.find((meal) => meal.id === id);
    if (!currentMeal) return;
    const current = formatTimeHM(currentMeal.ts, "en").replace(/\s/g, "");
    const input = window.prompt(`${t(lang, "alert.invalidTime")}`, current);
    if (!input) return;
    const parsed = parseTimeInput(input);
    if (!parsed) {
      window.alert(t(lang, "alert.invalidTime"));
      return;
    }
    const { hh, mm } = parsed;
    if (hh > 23 || mm > 59) {
      window.alert(t(lang, "alert.invalidTimeRange"));
      return;
    }
    setMeals((currentList) => currentList.map((meal) => {
      if (meal.id !== id) return meal;
      const nextDate = new Date(meal.ts);
      nextDate.setHours(hh, mm, 0, 0);
      return { ...meal, ts: nextDate.getTime() };
    }));
  }

  function exportMeals() {
    if (!allSorted.length) {
      window.alert(t(lang, "export.noData"));
      return;
    }
    const header = ["day_key", "date", "time", "type", "note"];
    const rows = allSorted.map((meal) => {
      const dayKey = getDayKey(meal.ts);
      const d = new Date(meal.ts);
      const date = d.toLocaleDateString(lang === "ru" ? "ru-RU" : "en-US", { year: "numeric", month: "2-digit", day: "2-digit" });
      const time = formatTimeHM(meal.ts, lang);
      return [dayKey, date, time, meal.isSnack ? "snack" : "meal", meal.note.split(";").join(",")];
    });
    const blob = new Blob([[header, ...rows].map((row) => row.join(";")).join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `eatlog_meals_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function resetHistory() {
    if (!meals.length) {
      window.alert(t(lang, "reset.empty"));
      return;
    }
    setConfirmState({
      title: t(lang, "reset.confirmTitle"),
      body: t(lang, "reset.confirm"),
      confirmText: t(lang, "reset.confirmOk"),
      danger: true,
      onConfirm: () => {
        setMeals([]);
        setConfirmState(null);
      }
    });
  }

  function stepGoal(target: keyof typeof goalDraft, delta: number, min: number, max: number) {
    setGoalDraft((current) => {
      const currentValue = normalizeNumberish(current[target]) ?? 0;
      const next = Math.min(max, Math.max(min, currentValue + delta));
      return { ...current, [target]: String(Number.isInteger(delta) ? Math.round(next) : roundToHalfHour(next)) };
    });
  }

  function saveGoalChanges() {
    if (!goalDirty) return;
    const next: GoalsState = {
      mealsPerDay: currentGoalValues.meals,
      maxSnacksPerDay: currentGoalValues.maxSnacks
    };
    persistGoals(next);
    setToast({ title: t(lang, "goals.saved") });
  }

  function sendToChatGpt() {
    if (!todayMeals.length) {
      window.alert(t(lang, "chatgpt.noData"));
      return false;
    }
    const foodLog = todayMeals
      .map((meal) => meal.note.trim())
      .filter(Boolean)
      .join("\n");
    if (!foodLog) {
      window.alert(t(lang, "chatgpt.noData"));
      return false;
    }
    const prompt = buildNutritionPrompt(lang, foodLog);
    if (!navigator.clipboard) {
      window.alert(t(lang, "chatgpt.copyError"));
      return false;
    }
    navigator.clipboard.writeText(prompt).then(() => {
      setToast({ title: t(lang, "chatgpt.toastTitle"), text: t(lang, "chatgpt.toastText") });
    }).catch(() => {
      window.alert(t(lang, "chatgpt.copyError"));
    });
    return true;
  }

  function closeInstallHelp() {
    markWelcomeSeen();
    setShowInstallHelp(false);
  }

  return (
    <div className="app-page">
      <div className="app-frame">
        <header className="app-header">
          <div className="flex min-w-0 items-center gap-3">
            <img src="/icons/icon-120.png?v=20261207" width={44} height={44} className="brand-mark" alt="" />
            <div>
              <h1 className="text-[28px] font-semibold leading-none tracking-[-0.055em]">EatLog<span className="text-accent">.</span></h1>
              <p className="mt-1 text-[11px] leading-none text-muted">{t(lang, "brand.kicker")}</p>
            </div>
          </div>
          <button type="button" onClick={() => setLang((current) => current === "ru" ? "en" : "ru")} className="language-button" aria-label={lang === "ru" ? "Переключить язык приложения" : "Switch app language"}>
            <Globe size={14} aria-hidden="true" />{lang.toUpperCase()}
          </button>
        </header>

        <nav className="nav-wrap" aria-label={t(lang, "nav.label")}>
          <div role="tablist" aria-label={t(lang, "nav.label")} className="main-tabs" onKeyDown={(event) => {
            const tabs: ViewKey[] = ["today", "stats", "goals"];
            const index = tabs.indexOf(view);
            const nextIndex = event.key === "ArrowRight" ? (index + 1) % tabs.length
              : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length
              : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : null;
            if (nextIndex == null) return;
            event.preventDefault();
            setView(tabs[nextIndex]);
            event.currentTarget.querySelector<HTMLButtonElement>(`#tab-${tabs[nextIndex]}`)?.focus();
          }}>
            {(["today", "stats", "goals"] as ViewKey[]).map((tab) => {
              const Icon = tab === "today" ? Utensils : tab === "stats" ? ChartNoAxesCombined : Target;
              return (
                <button key={tab} id={`tab-${tab}`} role="tab" aria-selected={view === tab} aria-controls={`panel-${tab}`} tabIndex={view === tab ? 0 : -1} onClick={() => setView(tab)} className="main-tab">
                  <Icon size={16} strokeWidth={1.7} aria-hidden="true" />{t(lang, `tab.${tab}` as never)}
                </button>
              );
            })}
          </div>
        </nav>

        <main id={`panel-${view}`} role="tabpanel" aria-labelledby={`tab-${view}`} className="pb-4">
          {view === "today" && (
            <div className="space-y-4">
              <section className="surface-card">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h2 className="section-title">{t(lang, "h.newMeal")}</h2>
                  <span className="section-icon" aria-hidden="true"><Utensils size={18} strokeWidth={1.6} /></span>
                </div>
                <label htmlFor="mealNote" className="sr-only">{t(lang, "textarea.label")}</label>
                <div className="relative">
                  <textarea id="mealNote" value={mealNote} onChange={(event) => editMealDraft(event.target.value)} placeholder={t(lang, "textarea.placeholder")} aria-invalid={!noteValid} aria-describedby={!noteValid ? "mealNoteHint" : isListening || voiceMessage ? "voiceStatus" : undefined} className="field min-h-[112px] pr-16" />
                  <button type="button" onClick={toggleDictation} disabled={voiceStopping} aria-pressed={isListening} aria-label={t(lang, isListening ? "voice.stop" : "voice.start")} title={t(lang, isListening ? "voice.stop" : "voice.start")} className={`voice-button ${isListening ? "voice-button-active" : ""}`}>
                    {isListening ? <Square size={15} fill="currentColor" aria-hidden="true" /> : <Mic size={19} strokeWidth={1.7} aria-hidden="true" />}
                  </button>
                </div>
                <p id="voiceStatus" role="status" className={isListening || voiceMessage ? "mt-2 text-xs leading-5 text-accent" : "sr-only"}>{isListening ? t(lang, voiceStopping ? "voice.processing" : "voice.listening") : voiceMessage}</p>
                {!noteValid ? <p id="mealNoteHint" className="mt-2 text-[11px] leading-5 text-danger">{t(lang, "textarea.error")}</p> : null}
                <button type="button" onClick={handleAddMeal} disabled={!noteValid || isListening} className="button-primary mt-4">
                  <Plus size={18} strokeWidth={1.8} aria-hidden="true" />{t(lang, "btn.eating")}
                </button>
                <p className="last-meal"><Clock3 size={13} aria-hidden="true" /><span>{t(lang, "last.meal")}<span className="font-medium text-text">{sinceLast}</span></span></p>
              </section>

              <section className="surface-card">
                <div className="mb-5 flex items-center justify-between gap-2">
                  <h2 className="text-[17px] font-semibold tracking-[-0.025em]">{formatTodayFeedTitle(lang)}</h2>
                  {todayMeals.length ? <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-accentSoft px-2 text-xs font-semibold text-accent">{todayMeals.length}</span> : null}
                </div>
                {!todayMeals.length ? (
                  <div className="empty-state">
                    <span className="empty-mark" aria-hidden="true"><Salad size={26} strokeWidth={1.4} /></span>
                    <p className="text-sm font-medium">{t(lang, "list.empty")}</p>
                  </div>
                ) : (
                  <div>
                    {todayMeals.map((meal, index) => {
                      const prev = index === 0 ? allSorted[allSorted.findIndex((item) => item.id === meal.id) - 1] : todayMeals[index - 1];
                      return (
                        <article key={meal.id} className="meal-entry">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`meal-time ${meal.isSnack ? "text-snack" : ""}`}>{formatTimeHM(meal.ts, lang)}</span>
                                {meal.isSnack ? <span className="snack-badge">{t(lang, "meal.badgeSnack")}</span> : null}
                              </div>
                              <p className="mt-2 break-words text-sm leading-6">{meal.note || t(lang, "no.description")}</p>
                            </div>
                            <button type="button" onClick={() => toggleSnack(meal.id)} aria-label={t(lang, "meal.badgeSnack")} aria-pressed={meal.isSnack} className="icon-button"><Cookie size={18} strokeWidth={1.6} /></button>
                          </div>
                          <p className="mt-2 text-[11px] leading-5 text-muted">{prev ? t(lang, "interval.sincePrev", { value: formatInterval(meal.ts - prev.ts, lang) }) : t(lang, "interval.first")}</p>
                          <div className="mt-3 flex justify-end gap-1.5">
                            <button type="button" onClick={() => editMealTime(meal.id)} aria-label={t(lang, "meal.editTime")} className="icon-button"><Clock3 size={16} /></button>
                            <button type="button" onClick={() => editMealNote(meal.id)} aria-label={t(lang, "meal.editNote")} className="icon-button"><Pencil size={16} /></button>
                            <button type="button" onClick={() => deleteMeal(meal.id)} aria-label={t(lang, "confirm.ok")} className="icon-button icon-button-danger"><Trash2 size={16} /></button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
                <div className="mt-5 rounded-[18px] bg-accentSoft/60 p-4">
                  {todayMeals.length ? <>
                    <a href={CHATGPT_TEMPORARY_CHAT_URL} target="_blank" rel="noopener noreferrer" onClick={(event) => { if (!sendToChatGpt()) event.preventDefault(); }} className="button-secondary w-full border-accent/15 text-accent">{t(lang, "chatgpt.btn")}<ArrowUpRight size={15} className="shrink-0" aria-hidden="true" /></a>
                    <p className="mt-2 text-[11px] leading-5 text-muted">{t(lang, "chatgpt.desc")}</p>
                  </> : <p className="text-xs leading-5 text-accent">{t(lang, "chatgpt.emptyHint")}</p>}
                </div>
              </section>
            </div>
          )}

          {view === "stats" && (
            <div className="space-y-4">
              <section className="surface-card">
                <div className="flex items-center justify-between gap-3"><h2 className="section-title">{t(lang, "period.stats")}</h2><span className="section-icon" aria-hidden="true"><ChartNoAxesCombined size={18} strokeWidth={1.6} /></span></div>
                <div className="period-selector" role="group" aria-label={t(lang, "period.stats")}>
                  {(["today", "7", "14", "21"] as PeriodKey[]).map((item) => (
                    <button key={item} type="button" onClick={() => setPeriod(item)} aria-pressed={period === item} aria-label={item === "today" ? t(lang, "period.today") : t(lang, "period.days", { count: item })} className="period-button">{t(lang, `period.${item}` as never)}</button>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {[
                    { label: t(lang, "stat.meals"), value: periodSummary.meals, icon: Utensils },
                    { label: t(lang, "stat.snacks"), value: periodSummary.snacks, icon: Cookie },
                    { label: t(lang, "stat.sleep"), value: periodSummary.sleep, icon: MoonStar },
                    { label: t(lang, "stat.dayInterval"), value: periodSummary.interval, icon: Clock3 }
                  ].map((item) => {
                    const placeholder = item.value === t(lang, "stats.notEnoughData");
                    return (
                      <div key={item.label} className="stat-tile">
                        <item.icon size={18} strokeWidth={1.6} className="stat-icon" aria-hidden="true" />
                        <div className={`break-words font-semibold leading-tight tracking-[-0.035em] ${placeholder ? "text-lg text-muted" : "text-[26px]"}`}>{item.value}</div>
                        <div className="mt-2 text-[11px] leading-4 text-muted">{item.label}</div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted"><Clock3 size={12} aria-hidden="true" />{t(lang, "stats.retention")}</p>
              </section>

              <section className="surface-card">
                <h2 className="text-[17px] font-semibold tracking-[-0.025em]">{t(lang, "daily.breakdown")}</h2>
                {!filteredStats.length ? (
                  <p className="py-5 text-sm text-muted">{t(lang, "stats.noPeriodData")}</p>
                ) : (
                  <div className="mt-4 max-h-[320px] overflow-auto rounded-2xl border border-line">
                    <div className="min-w-[300px]">
                      <div className={`sticky top-0 z-10 grid ${statsBreakdownGridClass} gap-1 border-b border-line bg-shell px-2 py-3 text-[10px] leading-4 text-muted`}>
                        <div>{t(lang, "table.date")}</div><div className="text-center">{t(lang, "table.mealsShort")}</div><div className="text-center">{t(lang, "table.snacksShort")}</div><div className="whitespace-pre-line text-center">{t(lang, "table.sleepShort")}</div><div className="whitespace-pre-line text-center">{t(lang, "table.dayIntervalShort")}</div>
                      </div>
                      {filteredStats.map((day, index) => {
                        const mealsOk = goals.mealsPerDay == null || day.count === goals.mealsPerDay;
                        const snacksWithin = goals.maxSnacksPerDay == null || day.snacksCount <= goals.maxSnacksPerDay;
                        const goalHit = mealsOk && snacksWithin;
                        return (
                          <button key={day.key} type="button" onClick={() => setDetailDay(day)} className={`w-full border-b border-line px-2 py-3.5 text-left transition-colors ${goalHit ? "bg-accentSoft/70" : "bg-panel hover:bg-shell"} ${index === filteredStats.length - 1 ? "border-b-0" : ""}`}>
                            <div className={`grid ${statsBreakdownGridClass} items-center gap-1 text-[11px] tabular-nums`}>
                              <div className="font-medium">{formatDateDMY(day.ts, lang)}</div><div className="text-center font-semibold">{day.count}</div><div className="text-center font-semibold">{day.snacksCount}</div><div className="text-center leading-tight text-muted">{day.sleepInterval ? formatInterval(day.sleepInterval, lang) : "–"}</div><div className="text-center leading-tight text-muted">{formatMealIntervalStat(day.avgInterval, lang)}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              <section className="surface-card">
                <h2 className="mb-4 text-[13px] font-semibold">{t(lang, "data.storage")}</h2>
                <button type="button" onClick={exportMeals} className="data-action"><span className="section-icon"><ArrowDownToLine size={17} /></span><span><span className="block text-sm font-medium">{t(lang, "export.btn")}</span><span className="mt-1 block text-[11px] leading-5 text-muted">{t(lang, "export.desc")}</span></span><ChevronRight size={15} className="text-muted" aria-hidden="true" /></button>
                <button type="button" onClick={resetHistory} className="data-action mt-2"><span className="section-icon bg-danger/5 text-danger"><Trash2 size={17} /></span><span><span className="block text-sm font-medium text-danger">{t(lang, "reset.btn")}</span><span className="mt-1 block text-[11px] leading-5 text-muted">{t(lang, "reset.hint")}</span></span><ChevronRight size={15} className="text-muted" aria-hidden="true" /></button>
              </section>
            </div>
          )}

          {view === "goals" && (
            <section className="surface-card">
              <div className="flex items-center justify-between gap-3"><h2 className="section-title">{t(lang, "goals.title")}</h2><span className="section-icon" aria-hidden="true"><Target size={18} strokeWidth={1.6} /></span></div>
              <div className="mt-5 space-y-3">
                <GoalSingle lang={lang} title={t(lang, "goals.mealsLabel")} hint={t(lang, "goals.mealsHint")} value={goalDraft.meals} onStep={(delta) => stepGoal("meals", delta, 0, 12)} />
                <GoalSingle lang={lang} title={t(lang, "goals.snacksLabel")} hint={t(lang, "goals.snacksHint")} value={goalDraft.maxSnacks} onStep={(delta) => stepGoal("maxSnacks", delta, 0, 12)} />
                <div className="rounded-[20px] bg-accentSoft/60 p-4">
                  <div className="flex items-center gap-2 text-[14px] font-semibold"><Clock3 size={16} className="text-accent" aria-hidden="true" />{t(lang, "goals.routineTitle")}</div>
                  {routineData.days >= 3 ? (
                    <>
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-panel p-3"><div className="text-[11px] leading-5 text-muted">{t(lang, "table.sleep")}</div><div className="mt-2 text-[22px] font-semibold tracking-[-0.03em]">{formatInterval(routineData.medianSleepInterval, lang)}</div></div>
                        <div className="rounded-2xl bg-panel p-3"><div className="text-[11px] leading-5 text-muted">{t(lang, "stat.dayInterval")}</div><div className="mt-2 text-[22px] font-semibold tracking-[-0.03em]">{formatInterval(routineData.medianDayInterval, lang)}</div></div>
                      </div>
                      <p className="mt-3 text-[11px] leading-5 text-muted">{t(lang, "goals.routineSubtitle", { count: routineData.days })}</p>
                    </>
                  ) : (
                    <div className="mt-4">
                      <p className="text-xs leading-5 text-muted">{t(lang, "goals.collectingHint")}</p>
                      <div className="mt-4 flex gap-1.5" aria-hidden="true">{[0, 1, 2].map((day) => <span key={day} className={`h-1 flex-1 rounded-full ${day < routineData.days ? "bg-accent" : "bg-accent/15"}`} />)}</div>
                      <p className="mt-2 text-[11px] text-accent">{t(lang, "goals.collectingProgress", { count: routineData.days })}</p>
                    </div>
                  )}
                </div>
              </div>
              <button type="button" disabled={!goalDirty} onClick={saveGoalChanges} className="button-primary mt-5">{t(lang, "goals.save")}</button>
              {goalDirty ? <p className="mt-3 text-[11px] leading-5 text-muted" role="status">{t(lang, "goals.statusDirty")}</p> : null}
            </section>
          )}
        </main>

        <footer className="app-footer">
          <div className="flex flex-wrap items-center justify-center gap-x-4">
            <a className="footer-link" href="./support.html">{t(lang, "footer.support")}</a><a className="footer-link" href="./privacy.html">{t(lang, "footer.privacy")}</a><button type="button" onClick={() => setShowInstallHelp(true)} className="footer-link">{t(lang, "footer.install")}</button>
          </div>
        </footer>
      </div>

      {detailDay ? (
        <Overlay onClose={() => setDetailDay(null)} title={formatDateDMY(detailDay.ts, lang)} closeLabel={t(lang, "dialog.close")}>
          {allSorted.filter((meal) => getDayKey(meal.ts) === detailDay.key).map((meal, index, list) => (
            <article key={meal.id} className="meal-entry">
              <div className="flex items-center gap-2"><span className={`meal-time ${meal.isSnack ? "text-snack" : ""}`}>{formatTimeHM(meal.ts, lang)}</span>{meal.isSnack ? <span className="snack-badge">{t(lang, "meal.badgeSnack")}</span> : null}</div>
              <p className="mt-2 break-words text-sm leading-6">{meal.note || t(lang, "no.description")}</p><p className="mt-2 text-xs leading-5 text-muted">{index === 0 ? t(lang, "interval.first") : t(lang, "interval.sincePrev", { value: formatInterval(meal.ts - list[index - 1].ts, lang) })}</p>
            </article>
          ))}
        </Overlay>
      ) : null}
      {showInstallHelp ? (
        <Overlay onClose={closeInstallHelp} title={t(lang, "welcome.notice.title")} closeLabel={t(lang, "dialog.close")}>
          <p className="text-sm leading-6 text-muted">{t(lang, "welcome.notice.body")}</p><button type="button" onClick={closeInstallHelp} className="button-primary mt-5">{t(lang, "welcome.notice.ok")}</button>
        </Overlay>
      ) : null}
      {showUpdateNotice && !showInstallHelp ? (
        <Overlay onClose={() => { markUpdateNoticeSeen(CURRENT_UPDATE_NOTICE_VERSION); setShowUpdateNotice(false); }} title={t(lang, "update.notice.title")} closeLabel={t(lang, "dialog.close")}>
          <p className="text-sm leading-6 text-muted">{t(lang, "update.notice.body")}</p><button type="button" onClick={() => { markUpdateNoticeSeen(CURRENT_UPDATE_NOTICE_VERSION); setShowUpdateNotice(false); }} className="button-primary mt-5">{t(lang, "update.notice.ok")}</button>
        </Overlay>
      ) : null}
      {confirmState ? (
        <Overlay onClose={() => setConfirmState(null)} title={confirmState.title ?? ""} closeLabel={t(lang, "dialog.close")}>
          <p className="text-sm leading-6 text-muted">{confirmState.body}</p>
          <div className="mt-5 flex gap-3"><button type="button" onClick={() => setConfirmState(null)} className="button-secondary flex-1">{t(lang, "prompt.cancel")}</button><button type="button" onClick={confirmState.onConfirm} className={`min-h-11 flex-1 rounded-xl px-4 text-sm font-semibold text-white ${confirmState.danger ? "bg-danger hover:bg-[#9f3b47]" : "bg-accent"}`}>{confirmState.confirmText ?? t(lang, "confirm.ok")}</button></div>
        </Overlay>
      ) : null}
      {toast ? <div role="status" className="fixed bottom-5 left-1/2 z-50 w-[min(320px,calc(100vw-28px))] -translate-x-1/2 rounded-2xl border border-line bg-panel px-4 py-3 shadow-shell"><p className="text-sm font-semibold">{toast.title}</p>{toast.text ? <p className="mt-1 text-xs text-muted">{toast.text}</p> : null}</div> : null}
    </div>
  );
}

function GoalSingle(props: { lang: Lang; title: string; hint: string; value: string; onStep: (delta: number) => void; }) {
  return (
    <div className="goal-card">
      <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-medium">{props.title}</h3><div className="w-[152px] shrink-0"><StepperValue {...props} /></div></div>
      {props.hint ? <p className="mt-3 text-xs leading-5 text-muted">{props.hint}</p> : null}
    </div>
  );
}

function StepperValue(props: { lang: Lang; title: string; value: string; onStep: (delta: number) => void; }) {
  return (
    <div className="stepper">
      <button type="button" onClick={() => props.onStep(-1)} aria-label={`${t(props.lang, "goals.decrease")}: ${props.title}`} className="icon-button text-lg">−</button>
      <output className="stepper-value" aria-label={props.title}>{props.value === "" ? "—" : props.value}</output>
      <button type="button" onClick={() => props.onStep(1)} aria-label={`${t(props.lang, "goals.increase")}: ${props.title}`} className="icon-button text-lg">+</button>
    </div>
  );
}

function Overlay(props: { title: string; closeLabel: string; children: ReactNode; onClose: () => void; }) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(props.onClose);
  closeRef.current = props.onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeRef.current();
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, textarea, [tabindex="0"]');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", handleKeyDown); previousFocus?.focus(); };
  }, []);

  return (
    <div className="overlay-backdrop" onClick={props.onClose}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="overlay-card outline-none" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between gap-3"><h2 id={titleId} className="text-lg font-semibold tracking-[-0.025em]">{props.title}</h2><button type="button" onClick={props.onClose} aria-label={props.closeLabel} className="icon-button shrink-0"><X size={18} /></button></div>
        <div className="mt-4">{props.children}</div>
      </div>
    </div>
  );
}

export default App;
