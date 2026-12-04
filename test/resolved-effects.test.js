import test from "node:test";
import assert from "node:assert/strict";
import { catalog, resolveCast } from "../src/magic/workshop.js";
import { accelerationAt } from "../src/magic/resolvedEffects.js";
import { readMagic } from "../src/magiaSzabalyok.js";
import { withCastSettlement } from "../src/magic/castSettlement.js";

const character = { stats: [60,60,60,100,50], currentFp: 58, skills: {
  Mágiaelmélet: 10, "Mágiahasználat (akadémikus)": 10, Esszenciafelszabadítás: 10 }, magic: { activeEp: 100 } };
const magic = readMagic(character);
const cast = (key, current, extra, attempt) => resolveCast(character, current,
  catalog.find(s => s.id === "official:" + key), "academic",
  { km: true, conditionsConfirmed: true, units: 1, effect: { start: 8, target: "self", rate: 10 }, ...extra },
  { id: "cast", roll: 1, recordedAt: "2026-12-04T10:00:00Z", ...attempt });

test("Gyorsítás begins after two segments; overlapping effects and expiry use the current speed", () => {
  const one = cast("gyorsitas", magic);
  assert.equal(one.castingLog.at(-1).effect.end, 70);
  assert.equal(cast("gyorsitas", one), one);
  const two = cast("gyorsitas", one, {effect:{start:10,target:"self"}}, {id:"second"});
  const at = (n, speed) => accelerationAt(two.castingLog,"self",n,speed,5,7);
  assert.equal(at(9,7).speed,7);
  assert.equal(at(10,7).speed,4);
  assert.equal(at(12,7).initiative,1);
  assert.equal(at(12,7).physicalDuration,2);
  assert.equal(at(72,9).speed,9);
  assert.equal(cast("gyorsitas", magic,{interrupted:true}),magic);
  assert.equal(cast("gyorsitas", magic,{}, {roll:100}).castingLog.at(-1)?.effect, undefined);
});

test("Self healing uses actual dice once, caps the shared health, and records the confirmed Ep", () => {
  const next = cast("sebgyogyitas",magic,{approvedEp:10},{healingDice:[5]});
  const healed = withCastSettlement(character,magic,next);
  assert.equal(healed.currentFp,60);
  assert.equal(healed.magic.castingLog[0].effect.approvedEp,10);
  assert.equal(healed.magic.activeEp,90);
  assert.equal(cast("sebgyogyitas",next,{approvedEp:10},{healingDice:[5]}),next);
  assert.equal(cast("sebgyogyitas",magic,{approvedEp:10},{healingDice:[7]}),magic);
  assert.equal(cast("sebgyogyitas",magic,{approvedEp:10,effect:{start:1,target:"Más",rate:10}},{healingDice:[2]}),magic);
});
