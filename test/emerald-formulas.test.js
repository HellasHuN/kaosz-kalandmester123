import test from "node:test";
import assert from "node:assert/strict";
import { emeraldSpells, resolveEmeraldFormula } from "../src/emerald/formulas.js";

function resolve(id, context) {
  return resolveEmeraldFormula(emeraldSpells.find(spell => spell.id === "official:" + id), context);
}

test("the Emerald Codex includes Nature Summoning on its final page", () => {
  assert.equal(emeraldSpells.length, 63);
  assert.equal(resolve("termeszetidezes").ep, 110);
  assert.equal(emeraldSpells.find(spell => spell.id === "official:termeszetidezes").page, 213);
});

test("life restoration enlarges the area and raises difficulty together", () => {
  assert.deepEqual(resolve("eletadas", { amount: 12 }), {
    ep: 80, difficulty: 7, power: 70, duration: "végleges", area: "12 méter átmérőjű kör",
  });
  assert.equal(resolve("eletadas", { amount: 9 }), null);
});

test("Bear Paw increases damage multiplier, difficulty and Ep up to power ten", () => {
  assert.deepEqual(resolve("medvemancs", { amount: 10 }), {
    ep: 60, difficulty: 6, power: 10, duration: "300 szegmens",
  });
  assert.equal(resolve("medvemancs", { amount: 11 }), null);
});

test("shaping an animal into a human doubles Ep for ten days", () => {
  assert.equal(resolve("emberre-formazas", { amount: 1 }).difficulty, 8);
  assert.deepEqual(resolve("emberre-formazas", { amount: 10 }), {
    ep: 110, difficulty: 10, power: 100, duration: "10 nap",
  });
});

test("forest spirits get their documented discount only in a druid forest", () => {
  assert.equal(resolve("orzok-teremtese").ep, 26);
  assert.deepEqual(resolve("orzok-teremtese", { druidForest: true }), {
    ep: 13, difficulty: 3, power: 50, duration: "elbocsátásig", range: "az egész druidaerdő",
  });
  assert.equal(resolve("tiltok-teremtese", { druidForest: true }).ep, 23);
});

test("Zhénia's forest spells cannot be priced as player casts", () => {
  for (const id of ["druidaerdo", "tiltott-erdo", "elatkozott-erdo"]) assert.equal(resolve(id), null);
});

test("all indexed formulas supply a summary and a default cost or an explicit restriction", async () => {
  const { emeraldEffects } = await import("../src/emerald/effects.js");
  assert.equal(Object.keys(emeraldEffects).length, emeraldSpells.length);
  for (const spell of emeraldSpells) {
    assert.ok(emeraldEffects[spell.id.slice(9)], spell.name);
    const cost = resolveEmeraldFormula(spell);
    if (spell.deityOnly) assert.equal(cost, null, spell.name);
    else assert.ok(Number.isSafeInteger(cost?.ep) && cost.ep > 0, spell.name);
  }
});

test("description-only modifications affect duration and cost", () => {
  assert.equal(resolve("nyomtalan-seta", { amount: 2 }).ep, 30);
  assert.equal(resolve("rovarok-uralma", { amount: 3 }).duration, "150 szegmens");
  assert.equal(resolve("erdoszellem", { amount: 2 }).difficulty, 7);
});
