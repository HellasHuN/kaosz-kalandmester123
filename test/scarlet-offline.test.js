import test from "node:test";
import assert from "node:assert/strict";
import { catalog, quote, createSession, cast } from "../src/scarlet/rules.js";

test("all official Scarlet spells have effects and a valid minimum cost", () => {
  assert.equal(catalog.length, 38);
  for (const spell of catalog) {
    assert.ok(spell.effect, spell.name);
    assert.ok(quote(spell, {}).ep > 0, spell.name);
  }
});

test("fire arrow and fire relocation scale per official formula", () => {
  const get = id => catalog.find(spell => spell.id === "official:" + id);
  assert.equal(quote(get("tuznyil"), {units: 4}).ep, 20);
  assert.equal(quote(get("tuziranyitas"), {units: 3, size: 4}).ep, 24);
  assert.equal(quote(get("langcsapok"), {units: 6}).ep, null);
});

test("casting settles the committed essence once and tracks backlash", () => {
  const state = createSession();
  const spell = catalog[0];
  const next = cast(state, spell, {}, {id: "test", roll: 100, confirmed: true});
  assert.equal(next.active, state.active - quote(spell, {}).ep);
  assert.equal(next.log[0].outcome, "critical-failure");
  assert.equal(cast(next, spell, {}, {id: "test", roll: 100, confirmed: true}), next);
});

test("every formula matches its rulebook minimum Ep", () => {
  const costsInBookOrder = {
    langhivas: 1, tuzkozpont: 10, "tuztol-vedo-varazs": 10, "sziporkazo-langok": 2,
    "izzo-tenyer": 4, "langolo-tenyer": 18, fellobbanas: 5, tuznyil: 5, "izzo-tekintet": 12,
    "hideg-tuz": 10, "suttogo-langok": 15, langkard: 10, langpenge: 10, tuzaura: 12,
    langpajzs: 10, tuzfal: 20, tuzketrec: 35, tuzgolyo: 30, tuzbillog: 32, tuzsereg: 18,
    tuzgyuru: 22, femizzitas: 65, tuziranyitas: 2, langcsapok: 15, "ostest-tuz": 80,
    tuzgat: 18, szikraeso: 60, "izzo-eso": 80, tuzcsapas: 40, "taszito-langok": 35,
    "hivogato-langok": 5, "hamvaszto-tuz": 90, langtenger: 55, "ovo-lang": 90,
    "pusztito-langforgeteg": 100, hoguta: 35, sarkanylehelet: 55, "az-elet-tuze": 2,
  };
  assert.deepEqual(Object.fromEntries(catalog.map(spell => [spell.slug, quote(spell, {}).ep])), costsInBookOrder);
});

test("spell-specific target, costs and power remain coupled", () => {
  const get = name => catalog.find(spell => spell.slug === name);
  assert.deepEqual(quote(get("tuzgyuru"), {other: true}), {ep: 44, difficulty: 7, power: 50});
  assert.equal(quote(get("tuzgolyo"), {ep: 31}).ep, 31);
  assert.equal(quote(get("tuzgolyo"), {ep: 29}).ep, null);
  assert.equal(quote(get("tuzgat"), {ep: 23}).ep, null);
  assert.equal(quote(get("tuzgat"), {ep: 24}).power, 33);
  assert.equal(quote(get("taszito-langok"), {ep: 70}).power, 76);
});

test("sacred prayers reserve Ep and spend it only on a matching cast", async () => {
  const {requestPrayer, resources} = await import("../src/scarlet/rules.js");
  const spell = catalog.find(item => item.slug === "tuzgyuru");
  const base = createSession();
  const prayer = requestPrayer(base, spell, {other: true}, "prayer", true, 2);
  assert.equal(prayer.active, base.active);
  assert.equal(resources(prayer).free, base.active - 44);
  assert.equal(prayer.prayers[0].prayerSegments, 440);
  const action = {id: "cast", form: "sacred", roll: 42, confirmed: true};
  assert.equal(cast(prayer, spell, {other: false}, action), prayer);
  const result = cast(prayer, spell, {other: true}, action);
  assert.equal(result.prayers.length, 0);
  assert.equal(result.active, base.active - 44);
});

test("KM rulings settle a critical success once and require permission", async () => {
  const {adjudicate} = await import("../src/scarlet/rules.js");
  const base = createSession();
  const spell = catalog.find(item => item.slug === "tuzgolyo");
  assert.equal(cast(base, spell, {}, {id: "manual", confirmed: true, ruling: "success"}), base);
  const result = cast(base, spell, {}, {id: "critical", confirmed: true, roll: 1});
  const ruling = {km: true, note: "A befektetett esszencia visszatér.", refund: 30};
  assert.equal(result.log[0].outcome, "critical-success");
  assert.equal(adjudicate(result, "critical", {...ruling, km: false}), result);
  const settled = adjudicate(result, "critical", ruling);
  assert.equal(settled.active, base.active);
  assert.equal(adjudicate(settled, "critical", ruling), settled);
});

test("failure shows spell-specific consequences and the 30-point backlash threshold", () => {
  const base = createSession();
  const spell = catalog.find(item => item.slug === "az-elet-tuze");
  const action = {confirmed: true, id: "failed", roll: 85, modifier: -40};
  const fail = cast(base, spell, {}, action);
  assert.equal(fail.log[0].outcome, "failure");
  assert.match(fail.log[0].effect, /legalább 1d6 Fp/);
  assert.equal(fail.log[0].pending, true);
  const ordinary = cast(base, spell, {}, {...action, roll: 70});
  assert.equal(ordinary.log[0].pending, false);
});

test("fatal failure requires a fate zone, except for the lethal special rule", async () => {
  const {adjudicate} = await import("../src/scarlet/rules.js");
  const base = createSession();
  const action = {confirmed: true, id: "fatal", roll: 100};
  const result = cast(base, catalog.find(item => item.slug === "tuzgolyo"), {}, action);
  assert.equal(adjudicate(result, "fatal", {km: true, note: "Naplózott következmény"}), result);
  const settled = adjudicate(result, "fatal", {km: true, note: "Naplózott következmény", fate: "neutral"});
  assert.equal(settled.log[0].fate, "neutral");
  assert.equal(settled.active, result.active);
  const lethal = cast(base, catalog.find(item => item.slug === "pusztito-langforgeteg"), {}, action);
  assert.equal(lethal.log[0].fateRequired, false);
  assert.match(lethal.log[0].effect, /varázsló halálát/);
});
