import assert from "node:assert/strict";
import test from "node:test";
import { devotionPatron } from "../src/elhivatottsag.js";
import { readMagic } from "../src/magiaSzabalyok.js";
import { getRows, workshopForms } from "../src/magic/workshop.js";

test("a szentély üres kódexlistával is megnyílik, a korábbi papság mentett jogai nem szállnak át", () => {
  const priest = { religion: "Ordinis", skills: { "Elhivatottság*": 2 } };
  const paths = character => workshopForms(character, readMagic(character));
  const rows = character => getRows(character, readMagic(character), { form: "sacred" });
  assert.deepEqual(paths(priest), ["sacred"]);
  assert.deepEqual(rows(priest), []);
  priest.magic = { sacredCodices: ["Skarlát"] };
  assert.ok(rows(priest).length > 0);
  const changed = { ...priest, ...devotionPatron(priest, "Wogard") };
  assert.deepEqual(paths(changed), ["sacred"]);
  assert.deepEqual(rows(changed), []);
  assert.ok(rows({ ...changed, ...devotionPatron(changed, "Ordinis") }).length > 0);
  assert.deepEqual(paths({ ...priest, religion: "" }), ["practical"]);
});

test("a forrásolt papi kódexek, a szintkorlát és a kivételek együtt érvényesülnek", () => {
  function spellsFor(religion, rank, magic) {
    const character = { religion, skills: { "Elhivatottság*": rank }, magic };
    return getRows(character, readMagic(character), { form: "sacred" }).map(row => row.spell);
  }
  const druid = spellsFor("Zhénia", 10);
  assert.deepEqual(new Set(druid.map(s => s.codex)), new Set(["Smaragd", "Alabástrom", "Azúr"]));
  assert.ok(druid.some(s => s.druidOnly));
  assert.ok(!druid.some(s => s.deityOnly));
  const yennon = spellsFor("Mark’yhennon", 10, { sacredCodices: ["Fekete", "Arany"] });
  assert.deepEqual(new Set(yennon.map(s => s.codex)), new Set(["Skarlát", "Azúr", "Alabástrom", "Gránit", "Kígyókő", "Ezüst"]));
  const yvorl = spellsFor("Yvorl", 1);
  assert.ok(yvorl.some(s => s.evilPrayer));
  assert.ok(yvorl.some(s => s.codex === "Smaragd"));
  assert.ok(!yvorl.some(s => s.druidOnly || s.difficulty > 1));
  assert.ok(spellsFor("Yvorl", 4).length > yvorl.length);
  const restricted = spellsFor("Yvorl", 1, { restrictedSpells: [{ form: "sacred", spellId: yvorl[0].id }] });
  assert.ok(!restricted.some(s => s.id === yvorl[0].id));
});

test("üres mentéshez és elfogyott pergamenhez nem jelenik meg praktika", () => {
  const character = { equipment: { items: [{ catalogId: "teszt-mondoka-official:langovo", quantity: 0 }] } };
  assert.deepEqual(getRows(character, readMagic(character), { form: "practical" }), []);
});
