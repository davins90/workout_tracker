import type { WeightHistoryEntry } from "./workout-data";

// Upper bound of the target range ("8–12" -> 12)
export function topOfRange(range: string): number | null {
  const nums = range.match(/\d+/g);
  return nums ? Number(nums[nums.length - 1]) : null;
}

// Typical next jump for the gym's equipment: small dumbbells by 1 kg, heavier ones by 2, machines and barbell by 5.
// If this exercise was already done with weights closer to each other, the smaller jump is possible here:
// ACSM (2009) asks for 2–10% at a time, less for small muscles
export function weightStep(kg: number, usedKg: number[] = []): number {
  const usual = kg < 10 ? 1 : kg < 25 ? 2 : 5;
  const used = Array.from(new Set(usedKg.filter((w) => w > 0))).sort((a, b) => a - b);
  const gaps = used.slice(1).map((w, i) => w - used[i]).filter((gap) => gap >= 1);
  return Math.min(usual, ...gaps);
}

export type ProgressionHint =
  // Add weight on the sets done with the heaviest weight, starting again from the bottom of the range
  | { kind: "kg"; sets: number[]; fromKg: number; toKg: number; reps: number }
  // Same weight, one more repetition on one set
  | { kind: "reps"; sets: number[]; kg: number; reps: number };

function filledSets(entry: WeightHistoryEntry, plannedSets: number) {
  return entry.serie
    .slice(0, plannedSets)
    .map((kg, index) => ({ index, kg, reps: entry.reps?.[index] }))
    .filter((s): s is { index: number; kg: number; reps: number } =>
      typeof s.kg === "number" && s.kg > 0 && typeof s.reps === "number");
}

function heaviest(sets: { index: number; kg: number; reps: number }[]) {
  const kg = Math.max(...sets.map((s) => s.kg));
  const top = sets.filter((s) => s.kg === kg);
  return { kg, top, reps: Math.min(...top.map((s) => s.reps)) };
}

// Double progression on the heaviest sets, so it also fits a pyramid (12-10-8 with growing weight):
// 1. they all reached the top of the range -> add weight, on those sets only;
// 2. they stood still for two sessions -> one more repetition, never more weight.
export function progressionHint(
  entry: WeightHistoryEntry | undefined,
  repsTarget: string,
  plannedSets: number,
  before?: WeightHistoryEntry,
  usedKg: number[] = []
): ProgressionHint | null {
  const top = topOfRange(repsTarget);
  if (!entry || top === null) return null;
  const nowSets = filledSets(entry, plannedSets);
  if (nowSets.length < plannedSets) return null;
  const now = heaviest(nowSets);
  if (now.reps >= top) {
    const bottom = Number(repsTarget.match(/\d+/)?.[0]);
    const toKg = Math.round((now.kg + weightStep(now.kg, usedKg)) * 100) / 100;
    return { kind: "kg", sets: now.top.map((s) => s.index), fromKg: now.kg, toKg, reps: bottom };
  }
  if (!before) return null;
  const prevSets = filledSets(before, plannedSets);
  if (prevSets.length < plannedSets) return null;
  const then = heaviest(prevSets);
  if (
    now.kg !== then.kg ||
    now.top.length !== then.top.length ||
    !now.top.every((s, i) => s.reps === then.top[i].reps)
  ) {
    return null;
  }
  const set = now.top.find((s) => s.reps === now.reps)!;
  return { kind: "reps", sets: [set.index], kg: now.kg, reps: now.reps + 1 };
}

// Variant to show when nothing was picked: the one used today, else the most recently used, else the first
export function defaultVariant(
  variants: string[],
  latestDate: (name: string) => string | undefined,
  today: string
): string {
  let best = variants[0];
  let bestDate = "";
  for (const v of variants) {
    const d = latestDate(v);
    if (d === today) return v;
    if (d && d > bestDate) {
      best = v;
      bestDate = d;
    }
  }
  return best;
}
