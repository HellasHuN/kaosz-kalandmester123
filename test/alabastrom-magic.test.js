import assert from "node:assert/strict";
import test from "node:test";

test("az Alabástrom kódex mind a 16 formulája saját szabályokkal szerepel", async () => {
  const { airSpells, airCost } = await import("../src/alabastrom/rules.js");
  assert.equal(airSpells.length, 16);
  const expected = {
    "legkozpont": 10, "vakito-feny": 18, "fantomlampas": 2,
    "a-lelegzo-erdo-fuvallata": 18, "rozsdacsapas": 2, "energiakorbacs": 22,
    "elterito-aura": 25, "csendgomb": 20, "villamcsapas": 55, "szelcsend": 36,
    "szikrazapor": 12, "villamlo-szem": 10, "repules": 10, "gombvillam": 100,
    "forgoszel": 90, "ostest-leg": 80,
  };
  for (const spell of airSpells) {
    assert.ok(spell.effect);
    assert.equal(airCost(spell, 2, { self: true }), expected[spell.id.split(":")[1]], spell.name);
  }
});

test("az esszenciaköltség a Repülés tömeghatárait és az egyedi korlátokat követi", async () => {
  const { airSpells, airCost } = await import("../src/alabastrom/rules.js");
  const spell = id => airSpells.find(entry => entry.id === "official:" + id);
  for (const [kg, cost] of [[100, 20], [101, 40], [150, 40], [151, 80], [200, 80], [201, null]]) {
    assert.equal(airCost(spell("repules"), 2, { self: false, kg }), cost);
  }
  assert.equal(airCost(spell("villamlo-szem"), 5), null);
  assert.equal(airCost(spell("csendgomb"), 6), null);
  assert.equal(airCost(spell("szelcsend"), 3), null);
  assert.equal(airCost(spell("fantomlampas"), Number.MAX_SAFE_INTEGER + 1), null);
});

test("a légmágia visszahatása legalább 30 pontos hibánál következik be", async () => {
  const { airTrialOutcome } = await import("../src/alabastrom/rules.js");
  assert.equal(airTrialOutcome(50, 1), "critical-success");
  assert.equal(airTrialOutcome(50, 50), "success");
  assert.equal(airTrialOutcome(50, 79), "failure");
  assert.equal(airTrialOutcome(50, 80), "backlash");
  assert.equal(airTrialOutcome(95, 100), "critical-failure");
});

test("a visszajátszott légvarázslási művelet csak egyszer von le Ep-t", async () => {
  const { applyAirResult } = await import("../src/alabastrom/casting.js");
  const magic = { activeEp: 20, acquisitions: [], airCastingLog: [] };
  const event = { id: "same", cost: 12, outcome: "failure", spellId: "official:szikrazapor" };
  const next = applyAirResult(magic, event);
  assert.equal(next.activeEp, 8);
  assert.equal(next.airCastingLog.length, 1);
  assert.equal(applyAirResult(next, event), next);
  assert.equal(applyAirResult(next, { ...event, id: "another" }), next);
});

test("dobás nélkül az Ep csak a KM döntésekor fogy el, és a döntés nem ismételhető", async () => {
  const { airSpells } = await import("../src/alabastrom/rules.js");
  const { castAirSpell, resolveAirReview } = await import("../src/alabastrom/casting.js");
  const spell = airSpells.find(item => item.id === "official:szikrazapor");
  const character = {
    stats: [55, 55, 55, 260, 60],
    skills: { "Mágiaelmélet": 10, "Mágiahasználat (akadémikus)": 10, "Esszenciafelszabadítás": 10 },
    magic: { activeEp: 100, academicSpecialization: { codex: "Alabástrom" },
      acquisitions: [{ spellId: spell.id, form: "academic" }] },
  };
  const params = { form: "academic", value: 1, conditionsConfirmed: true };
  const event = { id: "review", roll: null };
  const pending = castAirSpell(character, spell, params, event);
  assert.equal(pending.magic.activeEp, 100);
  assert.equal(pending.magic.airCastingLog[0].status, "pending");
  const decision = { success: true, consequence: "A varázslat létrejött." };
  const resolved = resolveAirReview(pending, event.id, decision);
  assert.equal(resolved.magic.activeEp, 88);
  assert.equal(resolved.magic.airCastingLog[0].status, "resolved");
  assert.equal(resolveAirReview(resolved, event.id, decision), resolved);
  const depleted = { ...character, magic: { ...character.magic, activeEp: 11 } };
  assert.equal(castAirSpell(depleted, spell, params, event), depleted);
});

test("a szakrális Repülés kikérése ugyanazt az Ep-t foglalja és használja fel", async () => {
  const { airSpells } = await import("../src/alabastrom/rules.js");
  const { castAirSpell, requestAirSpell } = await import("../src/alabastrom/casting.js");
  const spell = airSpells.find(item => item.id === "official:repules");
  const character = {
    stats: [55, 55, 55, 260, 60],
    skills: { "Elhivatottság*": 7, "Esszenciafelszabadítás": 10 },
    magic: { activeEp: 100, patron: "Tesztpapság", sacredCodices: ["Alabástrom"] },
  };
  const target = { self: false, kg: 110 };
  const prepared = requestAirSpell(character, spell, 2, target);
  assert.equal(prepared.magic.activeEp, 100);
  assert.equal(prepared.magic.acquisitions[0].ep, 40);
  const params = { form: "sacred", value: 2, target, conditionsConfirmed: true };
  const entry = { id: "sacred", roll: 1 };
  assert.equal(castAirSpell(prepared, spell, { ...params, value: 1 }, entry), prepared);
  const next = castAirSpell(prepared, spell, params, entry);
  assert.equal(next.magic.activeEp, 60);
  assert.equal(next.magic.acquisitions.length, 0);
  assert.equal(next.magic.airCastingLog[0].duration, "2 perc");
  assert.equal(next.magic.airCastingLog[0].outcome, "critical-success");
});

test("minden hivatalos formula sikeres létrehozása pontosan egyszer használ Ep-t", async () => {
  const { airSpells } = await import("../src/alabastrom/rules.js");
  const { castAirSpell } = await import("../src/alabastrom/casting.js");
  const costs = {
    legkozpont: 10, "vakito-feny": 18, fantomlampas: 1, "a-lelegzo-erdo-fuvallata": 12,
    rozsdacsapas: 1, energiakorbacs: 21, "elterito-aura": 25, csendgomb: 10,
    villamcsapas: 55, szelcsend: 18, szikrazapor: 12, "villamlo-szem": 5,
    repules: 5, gombvillam: 50, forgoszel: 90, "ostest-leg": 80,
  };
  for (const spell of airSpells) {
    const character = {
      stats: [55, 55, 55, 260, 60],
      skills: { "Mágiaelmélet": 10, "Mágiahasználat (akadémikus)": 10, "Esszenciafelszabadítás": 10 },
      magic: { activeEp: 100, acquisitions: [{ spellId: spell.id, form: "academic" }] },
    };
    const params = { form: "academic", value: 1, target: { self: true }, conditionsConfirmed: true };
    const event = { id: spell.id, roll: 2 };
    const result = castAirSpell(character, spell, params, event);
    assert.equal(result.magic.activeEp, 100 - costs[spell.id.slice(9)], spell.name);
    assert.equal(result.magic.airCastingLog[0].outcome, "success", spell.name);
    assert.equal(castAirSpell(result, spell, params, event), result);
    const unknown = { ...character, magic: { ...character.magic, acquisitions: [] } };
    assert.equal(castAirSpell(unknown, spell, params, event), unknown);
  }
});
