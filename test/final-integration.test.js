import assert from "node:assert/strict";
import { readdir, stat } from "node:fs/promises";
import test from "node:test";
import { academicMagicTrial, readMagic, spellAccess } from "../src/magiaSzabalyok.js";
import { adjudicateCast, catalog, codexOrder, grantFormula, resolveCast } from "../src/magic/workshop.js";
import manifest from "../docs/faji-kepanyag/manifest.json" with { type: "json" };

const date = "2026-11-29T12:00:00.000Z";
const apprentice = { id: "test-mage", stats: [55, 55, 55, 120, 50], skills: {},
  magic: { activeEp: 120, academicSpecialization: { codex: "Fekete" } } };
const black = catalog.find(spell => spell.id === "official:lelek-megszabaditasa");

test("all ten codices use a single, distinct catalog of 326 formulas", () => {
  assert.equal(catalog.length, 326);
  assert.equal(new Set(catalog.map(spell => spell.id)).size, 326);
  assert.deepEqual(new Set(catalog.map(spell => spell.codex)), new Set(codexOrder.slice(1)));
});

test("KM can grant a Black formula before training, and specialization may reach a target of 100", () => {
  const magic = grantFormula(apprentice, readMagic(apprentice), black, true);
  assert.equal(spellAccess(apprentice, magic, black, "academic").recorded, true);
  assert.equal(spellAccess(apprentice, magic, black, "academic").allowed, false);
  assert.equal(resolveCast(apprentice, magic, black, "academic", { km: true, conditionsConfirmed: true },
    { id: "untrained", manual: true, recordedAt: date }), magic);
  const trained = { ...apprentice, skills: { Mágiaelmélet: 8, "Mágiahasználat (akadémikus)": 8, Esszenciafelszabadítás: 10 } };
  assert.equal(academicMagicTrial(trained, magic, black, black.difficulty).target, 100);
  const failed = resolveCast(trained, magic, black, "academic", { conditionsConfirmed: true, fpConfirmed: true },
    { id: "critical", roll: 100, recordedAt: date });
  assert.equal(failed.activeEp, 120);
  assert.equal(failed.castingLog[0].status, "pending");
  const settled = adjudicateCast(trained, failed, "critical", 5, "Próbakövetkezmény", true);
  assert.equal(settled.activeEp, 115);
  assert.equal(adjudicateCast(trained, settled, "critical", 5, "Újabb levonás", true), settled);
});

test("a normal failure is pending and consumes Ep only once after the KM decision", () => {
  const spell = catalog.find(entry => entry.id === "official:langhivas");
  const character = { ...apprentice, skills: { Mágiaelmélet: 1, "Mágiahasználat (akadémikus)": 1, Esszenciafelszabadítás: 10 },
    magic: { activeEp: 80, acquisitions: [{ spellId: spell.id, form: "academic" }] } };
  const magic = readMagic(character);
  const result = resolveCast(character, magic, spell, "academic", { conditionsConfirmed: true },
    { id: "normal", roll: 99, recordedAt: date });
  assert.equal(result.activeEp, 80);
  assert.equal(result.castingLog.at(-1).status, "pending");
  const settled = adjudicateCast(character, result, "normal", 3, "KM-elbírálás", true);
  assert.equal(settled.activeEp, 77);
  assert.equal(adjudicateCast(character, settled, "normal", 3, "KM-elbírálás", true), settled);
});

test("the approved ancestry manifest references 118 files without substitutions", async () => {
  const root = new URL("../public/ancestry/", import.meta.url);
  const entries = manifest.races.flatMap(row => [
    row.background, row.legacyPortrait, ...[row.male, row.female, row.neutral].filter(Boolean).map(name => "portraits/" + name),
  ]);
  assert.equal(new Set(entries).size, 118);
  for (const entry of entries) assert.ok((await stat(new URL(entry, root))).size > 0, entry);
  const deployed = await readdir(root, { recursive: true });
  assert.equal(deployed.filter(name => name.endsWith(".webp")).length, 118);
});

test("temporary test casting requires all three skills and leaves learned formulas intact", () => {
  const spell = catalog.find(entry => entry.id === "official:langhivas");
  const character = {
    ...apprentice,
    skills: { Mágiaelmélet: 1, "Mágiahasználat (akadémikus)": 1, Esszenciafelszabadítás: 10 },
    magic: { activeEp: 80 },
  };
  const magic = readMagic(character);
  const context = { testAccess: true, conditionsConfirmed: true };
  assert.equal(spellAccess(character, magic, spell, "academic").recorded, false);
  for (const skill of Object.keys(character.skills)) {
    const incomplete = { ...character, skills: { ...character.skills, [skill]: 0 } };
    assert.equal(spellAccess(incomplete, magic, spell, "academic", context).temporary, false, skill);
  }
  assert.equal(spellAccess(character, magic, spell, "academic", context).temporary, true);
  const cast = resolveCast(character, magic, spell, "academic", context,
    { id: "test-success", roll: 1, recordedAt: date });
  assert.ok(cast.activeEp < magic.activeEp);
  assert.deepEqual(cast.acquisitions, []);
  const banned = { ...magic, restrictedSpells: [{ form: "academic", spellId: spell.id }] };
  assert.equal(spellAccess(character, banned, spell, "academic", context).allowed, false);
});
