import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readMagic } from "../src/magiaSzabalyok.js";
import { castPreview, catalog, resolveCast } from "../src/magic/workshop.js";

const [character] = JSON.parse(readFileSync(new URL("../public/test-characters.json", import.meta.url)));
const spell = catalog.find(item => item.id === "official:a-lelegzo-erdo-fuvallata");
const magic = readMagic(character);
const context = { testAccess: true, units: 3, conditionsConfirmed: true };

test("az Alabástrom paraméterezett költsége a közös előnézetben és naplóban egyezik", () => {
  assert.equal(castPreview(character, magic, spell, "academic", context).ep, 24);
  const next = resolveCast(character, magic, spell, "academic", context,
    { id: "test-air-cast", roll: 1, recordedAt: "2026-11-30T08:00:00Z" });
  assert.equal(next.activeEp, magic.activeEp - 24);
  assert.equal(next.castingLog.at(-1).spellName, spell.name);
  assert.equal(castPreview(character, magic, spell, "academic", { ...context, units: 0 }).ready, false);
});
