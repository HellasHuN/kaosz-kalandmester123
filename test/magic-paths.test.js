import assert from "node:assert/strict";
import test from "node:test";
import { devotionPatron } from "../src/elhivatottsag.js";
import { readMagic } from "../src/magiaSzabalyok.js";
import { getRows, workshopForms } from "../src/magic/workshop.js";

test("a szakrális út igazolt jogosultságot igényel, és az a korábbi papsághoz kötve marad", () => {
  const priest = { religion: "Yvorl", skills: { "Elhivatottság*": 2 } };
  const paths = character => workshopForms(character, readMagic(character));
  assert.deepEqual(paths(priest), ["practical"]);
  priest.magic = { sacredCodices: ["ellenőrizetlen kódex"] };
  assert.deepEqual(paths(priest), ["practical"]);
  priest.magic.sacredCodices = ["Skarlát"];
  assert.deepEqual(paths(priest), ["sacred"]);
  const changed = { ...priest, ...devotionPatron(priest, "Zhénia") };
  assert.deepEqual(paths(changed), ["practical"]);
  assert.deepEqual(paths({ ...changed, ...devotionPatron(changed, "Yvorl") }), ["sacred"]);
});

test("üres mentéshez és elfogyott pergamenhez nem jelenik meg praktika", () => {
  const character = { equipment: { items: [{ catalogId: "teszt-mondoka-official:langovo", quantity: 0 }] } };
  assert.deepEqual(getRows(character, readMagic(character), { form: "practical" }), []);
});
