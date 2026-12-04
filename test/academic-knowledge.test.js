import assert from "node:assert/strict";
import test from "node:test";
import { readMagic, spellAccess, spellReadiness } from "../src/magiaSzabalyok.js";
import { catalog, getRows } from "../src/magic/workshop.js";
import { setAcademicRestriction } from "../src/teszt/academic.js";

const character = { skills: { Mágiaelmélet: 3, "Mágiahasználat (akadémikus)": 3 }, magic: { activeEp: 10 } };
const magic = readMagic(character);
const spell = catalog.find(entry => entry.id === "official:magia-erzekelese");
const access = (current, effect, who = character) => spellAccess(who, current, effect, "academic");

test("academic knowledge follows both ranks at creation and play without energy release or stored grants", () => {
  for (const testAccess of [false, true]) {
    const rows = getRows(character, magic, { known: true, testAccess });
    assert.deepEqual([...new Set(rows.filter(row => Number.isInteger(row.spell.difficulty)).map(row => row.spell.difficulty))].sort(), [1, 2, 3]);
    assert.ok(rows.every(row => row.access.automatic && !row.access.recorded));
  }
  const third = catalog.find(entry => entry.id === "official:magiadetekcio");
  for (const skill of Object.keys(character.skills)) {
    assert.equal(access(magic, third, { skills: { ...character.skills, [skill]: 2 } }).automatic, false);
  }
  assert.deepEqual(magic.acquisitions, []);
});

test("spell and codex denials are independent, reversible, and override historical knowledge", () => {
  const learned = { ...magic, acquisitions: [{ form: "academic", spellId: spell.id }] };
  assert.equal(setAcademicRestriction(learned, "spell", spell.id, true, false), learned);
  const single = setAcademicRestriction(learned, "spell", spell.id, true, true);
  const both = setAcademicRestriction(single, "codex", spell.codex, true, true);
  const codexOnly = setAcademicRestriction(both, "spell", spell.id, false, true);
  for (const current of [single, both, codexOnly]) {
    assert.equal(access(current, spell).recorded, true);
    assert.equal(access(current, spell).automatic, false);
    assert.equal(spellReadiness(character, current, spell, "academic").state, "denied");
    assert.ok(!getRows(character, current, { known: true }).some(row => row.spell.id === spell.id));
    assert.equal(current.acquisitions, learned.acquisitions);
  }
  assert.equal(access(setAcademicRestriction(codexOnly, "codex", spell.codex, false, true), spell).automatic, true);
});
