import test from "node:test";
import assert from "node:assert/strict";
import { formulas, quote, cast, adjudicate, newSession, eligible } from "../independent/rules.js";

test("all 31 official formulas have rule summaries and a costing workflow", () => {
  assert.equal(formulas.length, 31);
  assert.equal(new Set(formulas.map(formula => formula.id)).size, 31);
  for (const formula of formulas) {
    assert.ok(formula.effect.length > 25, formula.name);
    assert.ok(quote(formula, {}, newSession()).error || quote(formula, {}, newSession()).ep > 0, formula.name);
  }
});

const find = slug => formulas.find(formula => formula.id === "official:" + slug);
test("parameters follow individual formulas", () => {
  const state = newSession();
  assert.equal(quote(find("varazslovedek"), { units: 3 }, state).ep, 15);
  assert.equal(quote(find("bunteto-tekintet"), { units: 5 }, state).ep, undefined);
  assert.equal(quote(find("mozdulatlansag-allatra-szemelyre"), { durations: [1, 2] }, state).ep, 48);
  assert.equal(quote(find("sebgyogyitas"), { units: 2, rate: 6 }, state).ep, undefined);
  assert.equal(quote(find("sebgyogyitas"), { units: 2, rate: 6, gm: true }, state).ep, 12);
});
test("normal failures consume Ep and critical failures can be finalized once", () => {
  const state = newSession();
  const spell = find("alyak-kardvarazsa");
  assert.ok(eligible(state, spell, "academic"));
  const inputs = { units: 5, confirmed: true, mode: "manual" };
  const fail = cast(state, spell, { ...inputs, roll: 99 }, "academic", "a");
  assert.equal(fail.log[0].status, "failure");
  assert.equal(fail.activeEp, state.activeEp - 5);
  const pending = cast(fail, spell, { ...inputs, roll: 100 }, "academic", "b");
  assert.equal(pending.log[0].status, "pending");
  assert.equal(pending.activeEp, fail.activeEp);
  assert.equal(cast(pending, spell, { ...inputs, roll: 1 }, "academic", "b"), pending);
  const settled = adjudicate(pending, "b", 12, "Visszahatás", true);
  assert.equal(settled.activeEp, pending.activeEp - 12);
  assert.equal(adjudicate(settled, "b", 12, "Visszahatás", true), settled);
});

test("sacred permission and reserved Ep are needed and one attempt consumes one prayer", async () => {
  const { prepare, freeEp, restore } = await import("../independent/rules.js");
  const spell = find("magia-erzekelese");
  const state = newSession();
  const inputs = { confirmed: true, mode: "manual", roll: 2 };
  assert.equal(cast(state, spell, inputs, "sacred", "prayer"), state);
  const allowed = { ...state, permissions: [spell.id] };
  const prepared = prepare(allowed, spell, quote(spell, {}, allowed), true);
  assert.equal(freeEp(prepared), allowed.activeEp - 5);
  const next = cast(restore(JSON.stringify(prepared)), spell, inputs, "sacred", "prayer");
  assert.equal(next.prepared.length, 0);
  assert.equal(next.activeEp, allowed.activeEp - 5);
  assert.equal(next.log[0].target, 99);
});

test("critical success and spontaneous feedback are distinguished", () => {
  const spell = find("varazsszaj");
  const state = newSession();
  const values = { message: "Nyílj ki", trigger: "közelítés", ep: 10, repeats: 2, modifier: 6, gm: true, confirmed: true, mode: "manual" };
  const lucky = cast(state, spell, { ...values, roll: 1 }, "academic", "lucky");
  assert.equal(lucky.log[0].outcome, "Abszolút siker");
  const sacred = { ...state, permissions: [spell.id], prepared: [{ spellId: spell.id, ep: 22 }] };
  const backlash = cast(sacred, spell, { ...values, roll: 90 }, "sacred", "backlash");
  assert.equal(backlash.log[0].outcome, "Spontán visszahatás");
});
