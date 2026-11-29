import assert from "node:assert/strict";
import test from "node:test";
import { azureSpells } from "../src/varazslatAdatok.js";
import { azureDescriptions } from "../src/magic/azure/descriptions.js";
import { azureCost, classifyAzureRoll } from "../src/magic/azure/rules.js";

const spell = id => azureSpells.find(entry => entry.id === `official:${id}`);

test("the rulebook descriptions match all 34 official spell IDs and pages", () => {
  assert.equal(azureSpells.length, 34);
  assert.deepEqual(Object.keys(azureDescriptions), azureSpells.map(entry => entry.id));
  for (const entry of azureSpells) {
    assert.equal(azureDescriptions[entry.id].page, entry.page);
    assert.ok(azureDescriptions[entry.id].text.length > 50, entry.name);
  }
  assert.match(azureDescriptions["official:jegvihar"].text, /20 métert/);
  assert.match(azureDescriptions["official:jegvihar"].text, /2d6/);
});

test("Whirlpool upgrades diameter and duration independently", () => {
  assert.deepEqual(azureCost(spell("orveny"), "academic", { diameter: 3, minutes: 2 }),
    { ep: 56, difficulty: 5, duration: "2 perc", effect: "3 méter átmérőjű örvény", breakdown: [14, 28, 14] });
  assert.equal(azureCost(spell("orveny"), "academic", { diameter: -1 }).ep, null);
});

test("Freezing increases the target mass by 10 kg for every 25 Ep", () => {
  assert.equal(azureCost(spell("fagyasztas"), "academic", { kilograms: 21 }).ep, 75);
  assert.equal(azureCost(spell("fagyasztas"), "academic", { kilograms: 10 }).ep, 25);
});

test("temperature protection is limited to ten minutes", () => {
  assert.equal(azureCost(spell("oltalom-hidegtol-melegtol"), "academic", { units: 10 }).ep, 20);
  assert.equal(azureCost(spell("oltalom-hidegtol-melegtol"), "academic", { units: 11 }).ep, null);
});

test("academic and sacred roll outcomes use the book's exact boundaries", () => {
  assert.equal(classifyAzureRoll(1, 1), "success");
  assert.equal(classifyAzureRoll(1, 2), "critical-success");
  assert.equal(classifyAzureRoll(100, 100), "critical-failure");
  assert.equal(classifyAzureRoll(70, 70), "success");
  assert.equal(classifyAzureRoll(99, 70), "failure");
  assert.equal(classifyAzureRoll(99, 69), "backlash");
  assert.equal(classifyAzureRoll(null, 69), null);
});

test("all original default costs match the 191–196 rulebook spell blocks", () => {
  const expected = [10, 1, 3, 2, 5, 5, 2, 5, 10, 30, 20, 6, 45, 10, 5, 25, 15, 6,
    20, 28, 10, 18, 45, 70, 28, 14, 75, 20, 25, 80, 18, 35, 88, 65];
  assert.deepEqual(azureSpells.map(entry => azureCost(entry, "academic", {
    units: 1, approvedEp: entry.ep.min ?? entry.ep.choices?.[0].amount,
  }).ep), expected);
});
