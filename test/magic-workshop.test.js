import assert from "node:assert/strict";
import test from "node:test";
import { adjudicateCast, catalog, castPreview, codexOrder, codexStatus, getRows, grantFormula, initialMage, requestFormula, resolveCast } from "../src/magic/workshop.js";

const byId = (id) => catalog.find(spell => spell.id === `official:${id}`);
const conditions = { conditionsConfirmed: true };
const cast = { id: "one", roll: 1, recordedAt: "2026-11-29T10:00:00Z" };

test("catalog lists each official formula once and searches without Hungarian accents", () => {
  const character = initialMage();
  const rows = getRows(character, character.magic, { query: "tuznyil", codex: "Skarlát" });
  assert.deepEqual(rows.map(row => row.spell.id), ["official:tuznyil"]);
  assert.equal(new Set(catalog.map(spell => spell.id)).size, catalog.length);
  assert.equal(getRows(character, character.magic, { codex: "Azúr", known: true }).length, 0);
});

test("one attempt spends Ep once and unlearned spells are blocked", () => {
  const mage = initialMage();
  const first = resolveCast(mage, mage.magic, byId("langhivas"), "academic", conditions, cast);
  assert.equal(first.activeEp, mage.magic.activeEp - 1);
  assert.equal(resolveCast(mage, first, byId("langhivas"), "academic", conditions, cast), first);
  assert.equal(resolveCast(mage, first, byId("vizpermet"), "academic", conditions, { ...cast, id: "two" }), first);
});

test("normal failure spends the computed cost and invalid parameters never charge Ep", () => {
  const mage = initialMage(), spell = byId("tuznyil");
  assert.equal(castPreview(mage, mage.magic, spell, "academic", { ...conditions, units: 2 }).ep, 10);
  const failed = resolveCast(mage, mage.magic, spell, "academic", { ...conditions, units: 2 }, { ...cast, roll: 99 });
  assert.equal(failed.activeEp, mage.magic.activeEp - 10);
  assert.equal(resolveCast(mage, mage.magic, spell, "academic", conditions, cast), mage.magic);
});

test("all ten codices have stable official entries and an absent catalog can be identified", () => {
  const expected = [31, 38, 34, 16, 15, 63, 86, 14, 19, 10];
  assert.deepEqual(codexOrder.slice(1).map(codex => catalog.filter(spell => spell.codex === codex).length), expected);
  assert.equal(codexStatus("Arany", catalog.filter(spell => spell.codex !== "Arany")), "missing");
});

test("specialization grants its checked bonus, with exceptions reserved for the KM", () => {
  const mage = initialMage();
  const specialized = { ...mage.magic, academicSpecialization: { codex: "Skarlát" } };
  assert.equal(castPreview(mage, specialized, byId("langhivas"), "academic", conditions).target, 100);
  assert.equal(getRows(mage, specialized, { codex: "Azúr" }).length, 0);
  assert.equal(grantFormula(mage, specialized, byId("vizpermet"), false), specialized);
  const approved = grantFormula(mage, specialized, byId("vizpermet"), true);
  assert.equal(getRows(mage, approved, { codex: "Azúr", known: true }).length, 1);
});

test("sacred authorization and a single reservation govern free and active Ep", () => {
  const mage = initialMage(), spell = byId("langhivas");
  assert.equal(requestFormula(mage, mage.magic, byId("vizpermet"), conditions), mage.magic);
  const reserved = requestFormula(mage, mage.magic, spell, conditions);
  assert.equal(reserved.activeEp, 100);
  assert.equal(reserved.acquisitions.at(-1).ep, 1);
  assert.equal(requestFormula(mage, reserved, spell, conditions), reserved);
  const casted = resolveCast(mage, reserved, spell, "sacred", conditions, cast);
  assert.equal(casted.activeEp, 99);
  assert.equal(casted.acquisitions.length, mage.magic.acquisitions.length);
  assert.equal(resolveCast(mage, casted, spell, "sacred", conditions, { ...cast, id: "two" }), casted);
});

test("critical failure locks that formula until a valid KM adjudication", () => {
  const mage = initialMage(), spell = byId("langhivas");
  const pending = resolveCast(mage, mage.magic, spell, "academic", conditions, { ...cast, roll: 100 });
  assert.equal(pending.activeEp, 100);
  assert.equal(pending.castingLog[0].status, "pending");
  assert.equal(resolveCast(mage, pending, spell, "academic", conditions, { ...cast, id: "two" }), pending);
  assert.equal(adjudicateCast(mage, pending, "one", 3, "Hatás nélkül", false), pending);
  assert.equal(adjudicateCast(mage, pending, "one", 101, "Hatás nélkül", true), pending);
  const resolved = adjudicateCast(mage, pending, "one", 3, "Hatás nélkül", true);
  assert.equal(resolved.activeEp, 97);
  assert.equal(adjudicateCast(mage, resolved, "one", 3, "Hatás nélkül", true), resolved);
});

test("arbitrary cost or difficulty needs KM approval and still observes release limits", () => {
  const mage = initialMage(), spell = byId("sebgyogyitas");
  assert.equal(castPreview(mage, mage.magic, spell, "academic", { ...conditions, approvedEp: 10 }).ready, false);
  assert.equal(castPreview(mage, mage.magic, spell, "academic", { ...conditions, approvedEp: 71, km: true }).ready, false);
  assert.equal(castPreview(mage, mage.magic, spell, "academic", { ...conditions, approvedEp: 10, km: true }).ready, true);
});
