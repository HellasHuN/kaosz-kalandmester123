import test from "node:test";
import assert from "node:assert/strict";
import { openingError, matchesCharacter } from "../src/karakterNyitas.js";

const base = { race: "Ember", gender: "Férfi", age: "28", ancestry: { race: "Ember", parents: [] }, ageLimits: [13, 70, 90, 110] };

test("az emberi korhatár inkluzív, az extrém és tört életkor kizárt", () => {
  assert.equal(openingError({ ...base, age: "90" }), "");
  for (const age of ["", "0", "91", "23.5"]) assert.ok(openingError({ ...base, age }));
});

test("az alfaj, a Gilf neme és a mágikus eredet jóváhagyása kötelező", () => {
  assert.ok(openingError({ ...base, race: "Elf" }));
  assert.ok(openingError({ ...base, race: "Gilf" }));
  const mixed = { ...base, race: "Félvér elf", ancestry: {
    race: "Félvér elf", parents: [{ race: "Elf" }, { race: "Gnóm" }],
  } };
  assert.ok(openingError(mixed));
  assert.equal(openingError({ ...mixed, ancestry: { ...mixed.ancestry, magicApproved: true } }), "");
  assert.ok(openingError({ ...mixed, ancestry: { ...mixed.ancestry, parents: [{ race: "Elf" }, { race: "Ogár" }] } }));
});

test("a keresés ékezet, kisbetű és több keresett szó szerint működik", () => {
  const saved = { name: "Váradi Arthen", race: "Ember", profession: "Szabad kalandor", age: "28" };
  assert.ok(matchesCharacter(saved, " VARADI  KALANDOR "));
  assert.ok(matchesCharacter(saved, "ember 28"));
  assert.equal(matchesCharacter(saved, "ork"), false);
});
