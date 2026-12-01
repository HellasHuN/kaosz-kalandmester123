import test from "node:test";
import assert from "node:assert/strict";
import { characterStats, statPoints, isPreviousStatBudget, effectiveAttribute, shiftComponentOverrides, clampAttributeAdjustment } from "../src/karakterFoeertekek.js";

test("275-point budget and legacy saved budgets", () => {
  assert.equal(statPoints(), 275);
  assert.equal(characterStats().reduce((a,b)=>a+b,0),275);
  assert.deepEqual([50,70,80,100].map(statPoints),[138,193,220,275]);
  assert.ok(isPreviousStatBudget(270,100));
  assert.ok(isPreviousStatBudget(189,70));
  assert.ok(!isPreviousStatBudget(269,100));
});
test("aptitude and its two components follow base, transfer and skill bonuses", () => {
  const c={stats:[55,60,55,55,50],adjustments:[0,5,0,0,0]};
  const values=(x,bonuses={})=>[0,1,-1].map(d=>effectiveAttribute(x,1,d,bonuses));
  assert.deepEqual(values(c),[60,65,55]);
  const raised={...c,stats:[55,61,55,55,50]};
  assert.deepEqual(values(raised),[61,66,56]);
  const lowered={...c,stats:[55,59,55,55,50]};
  assert.deepEqual(values(lowered),[59,64,54]);
  assert.deepEqual(values({...c,adjustments:[0,6,0,0,0]}),[60,66,54]);
  assert.deepEqual(values(c,{Rátermettség:2,Ügyesség:1}),[62,68,57]);
  assert.equal(clampAttributeAdjustment(59,12),11);
  const overrides=[null,{1:70,"-1":50}];
  const shifted=shiftComponentOverrides(overrides,1,1,0);
  assert.deepEqual(values({...raised,componentOverrides:shifted}),[61,71,51]);
  assert.deepEqual(shiftComponentOverrides(overrides,1,0,1)[1],{1:71,"-1":49});
  assert.equal(overrides[1][1],70);
});
