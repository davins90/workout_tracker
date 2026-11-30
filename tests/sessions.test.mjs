import { test } from "node:test";
import assert from "node:assert/strict";
import { allSessions, durationStats, previousEntryForDay } from "../src/lib/sessions.ts";
import { mergeHistories, sanitizeHistory, historiesEqual } from "../src/lib/history.ts";

const ex = (nome, serie) => ({ id: nome, nome, gruppo: "", serie, repsTarget: "8–12", recupero: 60 });
const A = { id: "a", titolo: "A", tipo: "base", durataStimata: "", esercizi: [ex("Panca", 4), ex("Lat", 4)] };
const B = { id: "b", titolo: "B", tipo: "base", durataStimata: "", esercizi: [ex("Pulley", 4)] };
const m = (n) => n * 60000;
const e = (data, ts, extra = {}) => ({ data, serie: [1, 1, 1, 1], ts, ...extra });

test("duration ignores the order of the exercises", () => {
  const one = allSessions({ Panca: [e("2026-11-01", m(10))], Lat: [e("2026-11-01", m(60))] }, [A, B]);
  const two = allSessions({ Lat: [e("2026-11-01", m(10))], Panca: [e("2026-11-01", m(60))] }, [A, B]);
  assert.equal(one[0].minutes, 50);
  assert.equal(two[0].minutes, 50);
  assert.equal(two[0].dayId, "a");
});

test("first edit and button press are used when present", () => {
  const [s] = allSessions(
    { Panca: [e("2026-11-01", m(10), { startTs: m(6), sessionStart: m(1) })], Lat: [e("2026-11-01", m(60))] }, [A, B]);
  assert.equal(s.minutes, 54);
  assert.equal(s.totalMinutes, 59);
});

test("mean leaves out today, other days, short workouts and late edits", () => {
  const h = {
    Panca: [e("2026-11-01", m(0)), e("2026-11-03", m(0)), e("2026-11-05", m(0)), e("2026-11-07", m(0))],
    Lat: [e("2026-11-01", m(50)), e("2026-11-05", m(600)), e("2026-11-07", m(20)), ],
    Pulley: [e("2026-11-02", m(0))],
  };
  const st = durationStats(allSessions(h, [A, B]), A, "2026-11-07");
  assert.deepEqual(st, { minutes: 50, sessions: 1, totalMinutes: null, totalSessions: 0 });
});

test("merge keeps the earliest starts, in either direction, and survives a round trip", () => {
  const first = { Panca: [{ data: "2026-11-01", serie: [1], reps: [8], ts: 100, startTs: 100, sessionStart: 50 }] };
  const later = { Panca: [{ data: "2026-11-01", serie: [2], reps: [8], ts: 200, startTs: 200 }] };
  const ab = mergeHistories(first, later);
  assert.deepEqual(ab.Panca[0], { data: "2026-11-01", serie: [2], reps: [8], ts: 200, startTs: 100, sessionStart: 50 });
  assert.ok(historiesEqual(ab, mergeHistories(later, first)));
  assert.ok(historiesEqual(ab, sanitizeHistory(JSON.parse(JSON.stringify(ab)))));
});

test("prefill follows the last session of the same day, else the last of any day", () => {
  const s = [{ date: "2026-11-01", dayId: "b" }, { date: "2026-11-05", dayId: "a" }];
  const b = { data: "2026-11-01", serie: [35, 35], reps: [12, 10] };
  const a = { data: "2026-11-05", serie: [40], reps: [10] };
  assert.equal(previousEntryForDay([b, a], s, "b", "2026-11-09"), b);
  assert.equal(previousEntryForDay([b, a], s, "a", "2026-11-09"), a);
  assert.equal(previousEntryForDay([a], s, "b", "2026-11-09"), a);
  assert.equal(previousEntryForDay([b, a], s, "b", "2026-11-01"), undefined);
});
