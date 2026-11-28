import assert from "node:assert/strict";
import test from "node:test";
import { inventoryRows, equipmentMass, filterRows, validateEntry } from "../src/equipment/inventory.js";

test("legacy inventory remains readable and unknown mass stays explicit", () => {
  const rows = inventoryRows({ items: { mellvert: 2, "old-item": 3 } });
  assert.equal(rows[0].quantity, 2);
  assert.deepEqual(equipmentMass(rows), { total: 0, incomplete: true });
  assert.equal(rows[1].catalogId, "old-item");
});

test("validated weight, search, sorting and worn filtering use character records", () => {
  const rows = inventoryRows({ items: [
    { id: "a", catalogId: "mellvert", quantity: 2, equipped: true, values: { massKg: 4, speedModifier: 2, armorLevel: 4 } },
    { id: "b", catalogId: "tor", quantity: 1 },
  ] });
  assert.deepEqual(equipmentMass(rows), { total: 8, incomplete: true });
  assert.deepEqual(filterRows(rows, "mellvert", "armor", "worn", "quantity").map(row => row.id), ["a"]);
  assert.deepEqual(filterRows(rows, "", "all", "owned", "name").map(row => row.id), ["b"]);
  assert.ok(validateEntry({ ...rows[0], quantity: 0 }));
  assert.ok(validateEntry({ ...rows[0], values: { ...rows[0].values, massKg: 999 } }));
  assert.equal(validateEntry(rows[0]), "");
});

test("KM override requires trusted mode and preserves already approved entries", () => {
  const entry = { catalogId: "mellvert", quantity: 1, values: { massKg: 9, speedModifier: 2, armorLevel: 4 } };
  assert.match(validateEntry(entry), /tartomány/);
  assert.equal(validateEntry(entry, { kmMode: true }), "");
  assert.equal(validateEntry(entry, { previous: entry }), "");
  assert.match(validateEntry({ ...entry, values: { massKg: 4 } }, { kmMode: true }), /pontosítandó/);
  assert.match(validateEntry({ ...entry, quantity: 0 }, { kmMode: true }), /mennyiség/);
});
