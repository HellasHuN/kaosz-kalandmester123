import test from "node:test";
import assert from "node:assert/strict";
import { approveWild, castWild, recordEruption, resolveBacklash, submitWild,
  validWildRequests, validWildEvents, wildTable } from "../src/magic/wildVortex.js";
import { wildControlTarget } from "../src/magiaSzabalyok.js";

const character = { disadvantages: ["Spontán mágia"], skills: { Esszenciakontroll: 3 }, stats: [55,55,55,120,50] };
const effect = { id: "old", name: "Vihar", description: "Szél", ep: 3, difficulty: 2 };
const magic = { activeEp: 11, wildEffects: [effect] };
const action = { id: "roll", effectId: "old", roll: 100 };

test("own effect awaits a KM ruling without changing existing wild effects", () => {
  const request = { id: "new", name: "Köd", description: "Köd gomolyog" };
  const pending = submitWild(character, magic, request);
  assert.ok(validWildRequests(pending.wildRequests));
  assert.equal(approveWild(character, pending, "new", 8, 4, false), pending);
  assert.equal(approveWild(character, pending, "new", -1, 4, true), pending);
  const approved = approveWild(character, pending, "new", 8, 4, true);
  assert.deepEqual(approved.wildEffects, [effect, { ...request, ep: 8, difficulty: 4 }]);
  assert.equal(submitWild(character, approved, request), approved);
  assert.equal(submitWild({ ...character, disadvantages: [] }, magic, request), magic);
});

test("directed success and failure cost the planned Ep exactly once; backlash is separate", () => {
  assert.equal(wildControlTarget(character, 2), 90);
  for (const roll of [1, 90, 91, 100]) {
    const result = castWild(character, magic, { ...action, roll }, false);
    assert.equal(result.wildEvents[0].success, roll <= 90);
    assert.equal(result.activeEp, 8);
    assert.equal(castWild(character, result, { ...action, roll }, false), result);
    assert.ok(validWildEvents(result.wildEvents));
    assert.equal(resolveBacklash(character, result, "roll", 56, "A célpont megsebesül.", false), result);
    const settled = resolveBacklash(character, result, "roll", 56, "A célpont megsebesül.", true);
    if (roll <= 90) assert.equal(settled, result);
    else {
      assert.equal(settled.wildEvents[0].decision, "A célpont megsebesül.");
      assert.equal(settled.activeEp, 8);
      assert.ok(validWildEvents(settled.wildEvents));
      assert.equal(resolveBacklash(character, settled, "roll", 1, "Más.", true), settled);
    }
  }
  assert.equal(castWild({ ...character, skills: {} }, magic, action, false), magic);
  const low = { ...magic, activeEp: 1 };
  assert.equal(castWild(character, low, action, true), low);
  const over = { ...magic, wildEffects: [{ ...effect, ep: 500 }] };
  assert.equal(castWild(character, over, action, false), over);
  const settled = castWild(character, over, { ...action, debit: 11 }, true);
  assert.equal(settled.activeEp, 0);
  assert.ok(settled.wildEvents[0].overflow);
});

test("eruption follows the KM ordered fate zone, good optional difficulty 10 control, or bad +25", () => {
  const base = { id: "eruption", zone: "neutral", tableRoll: 99, decision: "A KM rögzíti a hatást." };
  assert.equal(recordEruption(character, magic, base, false), magic);
  for (const [zone, controlRoll, tableRoll, total, controlled] of [
    ["neutral", null, 99, 99, false], ["good", null, 100, 100, false], ["good", 100, 6, 6, false],
    ["good", 1, null, null, true], ["bad", null, 80, 105, false],
  ]) {
    const action = { ...base, zone, controlRoll, tableRoll };
    const next = recordEruption(character, magic, action, true);
    assert.equal(next.wildEvents[0].total, total);
    assert.equal(next.wildEvents[0].controlled, controlled);
    assert.ok(validWildEvents(next.wildEvents));
    assert.equal(next.activeEp, magic.activeEp);
    assert.equal(recordEruption(character, next, action, true), next);
  }
  assert.match(wildTable(105), /KM dönt/);
  assert.match(wildTable(100), /Nincs sorsdobás/);
  for (const roll of [1,2,6,11,21,41,61,66,71,86,96]) assert.ok(wildTable(roll));
});
