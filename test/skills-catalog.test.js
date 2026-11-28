import test from "node:test";
import assert from "node:assert/strict";
import { skillEntry, skillMatches } from "../src/jartassagKatalogus.js";

test("rulebook categories follow the base skill through specializations", () => {
  assert.equal(skillEntry("Akrobatika").category, "nappal");
  assert.equal(skillEntry("Fegyverforgatás").category, "ver");
  assert.equal(skillEntry("Zárnyitás").category, "ejszaka");
  assert.equal(skillEntry("Mágiahasználat (akadémikus)").category, "feny");
});

test("Hungarian skill search supports unaccented input", () => {
  assert.equal(skillMatches("Mágiaelmélet", " magia "), true);
  assert.equal(skillMatches("Mágiaelmélet", "harc"), false);
});

test("each catalog entry has a rulebook category", async () => {
  const { skillCatalog } = await import("../src/jartassagKatalogus.js");
  assert.deepEqual(skillCatalog.filter((name) => !skillEntry(name).category), []);
});

test("the catalog includes a short description for every training choice", async () => {
  const { skillCatalog } = await import("../src/jartassagKatalogus.js");
  assert.deepEqual(skillCatalog.filter((name) => !skillEntry(name).description), []);
});
