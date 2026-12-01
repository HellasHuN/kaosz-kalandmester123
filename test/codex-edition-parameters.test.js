import assert from "node:assert/strict";
import test from "node:test";
import { catalog, castPreview, adjudicateCast, resolveCast } from "../src/magic/workshop.js";
import { editionFields } from "../src/magic/editionParameters.js";
import { withCastSettlement } from "../src/magic/castSettlement.js";
import { readMagic } from "../src/magiaSzabalyok.js";

const actor = { stats: [100, 55, 55, 120, 50], currentFp: 100,
  skills: { "Mágiahasználat (akadémikus)": 10, Mágiaelmélet: 10, Esszenciafelszabadítás: 10 },
  magic: { activeEp: 120 } };
const get = id => catalog.find(spell => spell.id === "official:" + id);
const context = { editionRules: true, conditionsConfirmed: true, testAccess: true, fpConfirmed: true };

test("individual codices quote the parameters layer without changing the combined view", () => {
  for (const [id, editionValues, ep] of [
    ["orveny", { diameter: 3, minutes: 2 }, 56],
    ["fagyasztas", { kilograms: 11 }, 50],
    ["acelbor", { quantity: 2 }, 40],
    ["keregbor", { amount: 2 }, 24],
    ["lelek-megkotese", { level: 4 }, 40],
    ["etel-ital-teremtese", { units: 2 }, 40],
    ["alom", { boost: 2, reach: true }, 80],
    ["buzfal", { volume: 2 }, 10],
  ]) {
    const quote = castPreview(actor, readMagic(actor), get(id), "academic", { ...context, editionValues });
    assert.equal(quote.ep, ep, id);
  }
  assert.equal(castPreview(actor, readMagic(actor), get("orveny"), "academic",
    { ...context, editionRules: false, editionValues: { diameter: 3, minutes: 2 } }).edition, undefined);
  const flooded = castPreview(actor, readMagic(actor), get("homokvihar"), "academic",
    { ...context, editionValues: { terrain: "water" } });
  assert.equal(flooded.ready, false);
});

test("Black overflow requires KM authorization, debits Fp once, and leaves failed Ep for adjudication", () => {
  const restricted = { ...actor, skills: { ...actor.skills, Esszenciafelszabadítás: 1 } };
  const magic = readMagic(restricted);
  const spell = get("csontpajzs");
  const attempt = { id: "overflow-attempt", roll: 100, recordedAt: "2026-11-30T11:00:00Z" };
  assert.equal(resolveCast(restricted, magic, spell, "academic", { ...context, overflowApproved: true }, attempt), magic);
  assert.equal(resolveCast(restricted, magic, spell, "academic", { ...context, km: true }, attempt), magic);
  const authorized = { ...context, km: true, overflowApproved: true };
  const failed = resolveCast(restricted, magic, spell, "academic", authorized, attempt);
  const saved = withCastSettlement(restricted, magic, failed);
  assert.equal(saved.currentFp, 60);
  assert.equal(saved.magic.activeEp, 120);
  assert.equal(saved.magic.castingLog[0].overflowFp, 40);
  assert.equal(saved.magic.castingLog[0].status, "pending");
  assert.equal(resolveCast(saved, saved.magic, spell, "academic", authorized, attempt), saved.magic);
  const settled = adjudicateCast(saved, saved.magic, attempt.id, 7, "A KM döntése", true);
  const final = withCastSettlement(saved, saved.magic, settled);
  assert.equal(final.currentFp, 60);
  assert.equal(final.magic.activeEp, 113);
});

test("Black embedded curse has its own roll and shares the same pending Ep settlement", () => {
  const spell = get("ronto-szem");
  const magic = readMagic(actor);
  const attempt = { id: "embedded", roll: 1, embeddedRoll: 100, recordedAt: "2026-11-30T11:00:00Z" };
  const rules = { ...context, km: true, editionValues: { ritual: 3 } };
  const quote = castPreview(actor, magic, spell, "academic", rules);
  assert.ok(quote.edition.embedded);
  assert.ok(quote.target <= 100);
  assert.ok(quote.embeddedTarget != null);
  assert.equal(resolveCast(actor, magic, spell, "academic", rules, { ...attempt, embeddedRoll: undefined }), magic);
  const pending = resolveCast(actor, magic, spell, "academic", rules, attempt);
  assert.equal(pending.activeEp, magic.activeEp);
  assert.equal(pending.castingLog[0].embeddedRoll, 100);
  assert.equal(pending.castingLog[0].status, "pending");
});

test("Silver delay queues the chosen formula with the shared spell permission and energy checks", () => {
  const magic = readMagic(actor);
  const first = { id: "delay", roll: 1, recordedAt: "2026-11-30T11:00:00Z" };
  const second = { ...first, id: "linked" };
  assert.equal(editionFields(get("kesleltetes"), 10).find(field => field.key === "linked").initial, "official:levitalas");
  const rules = { ...context, editionValues: { linked: "official:levitalas", units: 2 } };
  const delayed = resolveCast(actor, magic, get("kesleltetes"), "academic", rules, first);
  assert.deepEqual(delayed.silverChain, { spellId: "official:levitalas", form: "academic", delay: 100 });
  assert.equal(delayed.activeEp, 118);
  assert.equal(resolveCast(actor, delayed, get("langhivas"), "academic", context, second), delayed);
  const done = resolveCast(actor, delayed, get("levitalas"), "academic", context, second);
  assert.equal(done.silverChain, null);
  assert.equal(done.castingLog.at(-1).delayedBy, 100);
});

test("Black mixed Fp checks contact and settles the caster share once", () => {
  const magic = readMagic(actor);
  const spell = get("csontpajzs");
  const attempt = { id: "external-fp", roll: 1, recordedAt: "2026-11-30T11:00:00Z" };
  const input = { ...context, blackExternalFp: 3 };
  assert.equal(resolveCast(actor, magic, spell, "academic", input, attempt), magic);
  const cast = resolveCast(actor, magic, spell, "academic", { ...input, blackContact: true }, attempt);
  assert.equal(cast.activeEp, 100);
  const saved = withCastSettlement(actor, magic, cast);
  assert.equal(saved.currentFp, 95);
  assert.equal(saved.magic.castingLog[0].externalFp, 3);
  assert.equal(saved.magic.castingLog[0].ownFp, 5);
});
