import { test } from "node:test";
import assert from "node:assert/strict";
import { progressionHint, weightStep } from "../src/lib/progression.ts";

const e = (serie, reps) => ({ data: "2026-12-01", serie, reps });

test("a pyramid that stands still gets one more rep on its heaviest set, not more weight", () => {
  const same = e([8, 8, 9], [12, 10, 8]);
  assert.deepEqual(progressionHint(same, "8–12", 3, same), { kind: "reps", sets: [2], kg: 9, reps: 9 });
});

test("no hint while it is already improving, or with a single session", () => {
  assert.equal(progressionHint(e([8, 8, 9], [12, 10, 9]), "8–12", 3, e([8, 8, 9], [12, 10, 8])), null);
  assert.equal(progressionHint(e([8, 8, 10], [12, 10, 8]), "8–12", 3, e([8, 8, 9], [12, 10, 8])), null);
  assert.equal(progressionHint(e([8, 8, 9], [12, 10, 8]), "8–12", 3), null);
});

test("no hint after a worse or shorter session", () => {
  const full = e([8, 8, 9], [12, 10, 8]);
  assert.equal(progressionHint(e([8, 8, 9], [12, 10, 7]), "8–12", 3, full), null);
  assert.equal(progressionHint(e([8, 8, null], [12, 10, null]), "8–12", 3, full), null);
});

test("top of the range: weight goes up only on the heaviest sets", () => {
  assert.deepEqual(progressionHint(e([8, 8, 9], [12, 12, 12]), "8–12", 3), { kind: "kg", sets: [2], fromKg: 9, toKg: 10, reps: 8 });
  assert.deepEqual(progressionHint(e([8, 8, 8], [12, 12, 12]), "8–12", 3).sets, [0, 1, 2]);
});

test("two heaviest sets: the weaker one gets the extra rep", () => {
  const same = e([40, 45, 50, 50], [12, 10, 9, 8]);
  assert.deepEqual(progressionHint(same, "8–12", 4, same).sets, [3]);
});

test("the jump follows the weights already used", () => {
  assert.equal(weightStep(45), 5);
  assert.equal(weightStep(45, [35, 40, 42, 45]), 2);
  assert.equal(weightStep(80, [70, 80, 90]), 5);
  assert.equal(weightStep(9, [8, 9, 9]), 1);
});
