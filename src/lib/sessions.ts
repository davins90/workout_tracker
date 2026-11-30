import type { ExerciseHistoryMap, WeightHistoryEntry, WorkoutDay } from "./workout-data";

export interface SessionSummary {
  date: string; // "yyyy-MM-dd"
  dayId: string; // which program day it was
  exercises: number;
  sets: number;
  minutes: number | null; // first to last save, when timestamps exist
  totalMinutes: number | null; // from "Inizia allenamento" to the last save, when it was pressed
}

const countSets = (serie: (number | null)[]) => serie.filter((v) => v !== null && v !== undefined).length;

// Every exercise name a day can record, variants included
function dayNames(day: WorkoutDay): Set<string> {
  const names = new Set<string>();
  for (const ex of day.esercizi) {
    names.add(ex.nome);
    for (const v of ex.varianti ?? []) names.add(v);
  }
  return names;
}

// All training days, oldest first, with the program day each one matches.
// Exercises shared by several days (chest press, lateral raises) do not decide; the others do.
// The order of the exercises does not matter: only the earliest and the latest save count.
export function allSessions(history: ExerciseHistoryMap, days: WorkoutDay[]): SessionSummary[] {
  if (days.length === 0) return [];
  const byDate = new Map<string, { name: string; sets: number; entry: WeightHistoryEntry }[]>();
  for (const [name, entries] of Object.entries(history)) {
    for (const e of entries) {
      const sets = countSets(e.serie);
      if (sets === 0) continue;
      const list = byDate.get(e.data) ?? [];
      list.push({ name, sets, entry: e });
      byDate.set(e.data, list);
    }
  }

  const namesPerDay = days.map(dayNames);
  const minutesBetween = (from: number, to: number) => Math.round((to - from) / 60000);

  return Array.from(byDate.keys()).sort().map((date) => {
    const rows = byDate.get(date)!;
    const scores = namesPerDay.map((names, i) =>
      rows.filter((r) => names.has(r.name) && namesPerDay.every((other, j) => j === i || !other.has(r.name))).length
    );
    const isNum = (t: number | undefined): t is number => typeof t === "number";
    const ends = rows.map((r) => r.entry.ts).filter(isNum);
    const begins = rows.map((r) => r.entry.startTs ?? r.entry.ts).filter(isNum);
    const pressed = rows.map((r) => r.entry.sessionStart).filter(isNum);
    const end = Math.max(...ends);
    return {
      date,
      dayId: days[scores.indexOf(Math.max(...scores))].id,
      exercises: rows.length,
      sets: rows.reduce((n, r) => n + r.sets, 0),
      minutes: ends.length >= 2 ? minutesBetween(Math.min(...begins), end) : null,
      totalMinutes: ends.length >= 1 && pressed.length >= 1 ? minutesBetween(Math.min(...pressed), end) : null,
    };
  });
}

export function lastSession(history: ExerciseHistoryMap, days: WorkoutDay[]): SessionSummary | null {
  return allSessions(history, days).at(-1) ?? null;
}

// The entry to start from on a program day: the last one done on that same day,
// else (never done there) the last one on any day. Entries must be sorted by date.
export function previousEntryForDay(
  entries: WeightHistoryEntry[],
  sessions: SessionSummary[],
  dayId: string,
  beforeDate: string
): WeightHistoryEntry | undefined {
  const past = entries.filter((e) => e.data < beforeDate && countSets(e.serie) > 0);
  const dates = new Set(sessions.filter((s) => s.dayId === dayId).map((s) => s.date));
  return past.filter((e) => dates.has(e.data) && e.reps).at(-1) ?? past.at(-1);
}

export interface DurationStats {
  minutes: number | null; // mean, first to last save
  sessions: number;
  totalMinutes: number | null; // mean from "Inizia allenamento" to the last save
  totalSessions: number;
}

// Below this share of the planned sets a workout was cut short; above the cap something was edited hours later
const MIN_SETS_SHARE = 0.7;
const MAX_MINUTES = 180;

// Real mean duration of a program day; today is left out because it may still be going on
export function durationStats(sessions: SessionSummary[], day: WorkoutDay, today: string): DurationStats {
  const planned = day.esercizi.reduce((n, e) => n + (e.opzionale ? 0 : e.serie), 0);
  const done = sessions.filter((s) => s.dayId === day.id && s.date < today && s.sets >= planned * MIN_SETS_SHARE);
  const valid = (m: number | null): m is number => m !== null && m > 0 && m <= MAX_MINUTES;
  const mean = (v: number[]) => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null);
  const recorded = done.map((s) => s.minutes).filter(valid);
  const total = done.map((s) => s.totalMinutes).filter(valid);
  return { minutes: mean(recorded), sessions: recorded.length, totalMinutes: mean(total), totalSessions: total.length };
}

// The day after the last one, in program order
export function nextDayId(last: SessionSummary | null, days: WorkoutDay[]): string | null {
  if (days.length === 0) return null;
  if (!last) return days[0].id;
  const i = days.findIndex((d) => d.id === last.dayId);
  return days[(i + 1) % days.length].id;
}
