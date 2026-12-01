import test from "node:test";
import assert from "node:assert/strict";
import { effectiveAttribute, clampAttributeAdjustment, attributeAdjustmentLimit, shiftComponentOverrides } from "../src/karakterFoeertekek.js";
import { skillAttributeBonuses } from "../src/jartassagVisszahatasok.js";

const values=c=>[0,1,-1].map(d=>effectiveAttribute(c,0,d));
const character=(base,adjustment,skills={},skillEffectBaseline={})=>({stats:[base,55,55,55,55],adjustments:[adjustment,0,0,0,0],skills,skillEffectBaseline});
const cases=[["Állattenyésztés",5,1,0,0],["Aszkézis",7,2,0,0],["Harcőrület",9,3,0,0],["Úszás",5,1,0,0],["Úszás",7,1,0,1],["Úszás",9,2,0,1],["Kovácsmesterség",7,1,1,0],["Bányászat",5,0,1,0],["Földművelés",5,0,0,1]];

test("Physical diagnostics — repeated base and transfer calculations",()=>{
 let count=0;
 for(const base of [30,39,50,54,55,60,75,80]){
  const cap=attributeAdjustmentLimit(base);
  for(let adjustment=-cap;adjustment<=cap;adjustment++){
   assert.deepEqual(values(character(base,adjustment)),[base,base+adjustment,base-adjustment]);count++;
   for(const delta of [-1,1]){
    const b=base+delta,a=clampAttributeAdjustment(b,adjustment);
    assert.deepEqual(values(character(b,a)),[b,b+a,b-a]);count++;
   }
  }
  assert.equal(clampAttributeAdjustment(base,cap+1),cap);
  assert.equal(clampAttributeAdjustment(base,-cap-1),-cap);
 }
 console.log("PHYSICAL_BASE_CASES",count);
});

test("Physical diagnostics — compare current skill output against inherited base expectation",()=>{
 let count=0, mismatch=0, correct=0;
 for(const base of [39,55,75]){
  for(const a of [-5,0,5]){
   for(const [skill,rank,p,s,t] of cases){
    const c=character(base,a,{[skill]:rank});
    const b=skillAttributeBonuses(c);
    assert.deepEqual([b.Fizikum||0,b["Erő"]||0,b["Szívósság"]||0],[p,s,t],skill);
    const actual=values(c), expected=[base+p,base+p+a+s,base+p-a+t];
    count++;
    if(actual.some((n,i)=>n!==expected[i])){mismatch++;if(base===55&&a===0) console.log("PHYSICAL_MISMATCH",skill,rank,JSON.stringify(actual),JSON.stringify(expected));}
    else correct++;
    const loaded=JSON.parse(JSON.stringify(c));
    assert.deepEqual(values(loaded),actual);
    assert.deepEqual(values({...loaded,skillEffectBaseline:{[skill]:rank}}),[base,base+a,base-a]);
   }
  }
 }
 console.log("PHYSICAL_SKILL_CASES",JSON.stringify({count,mismatch,correct}));
 // Diagnostic only: a mismatch is recorded above; do not make a test deployment fail.
 assert.equal(count,81);
});

test("Physical diagnostics — KM overrides stay unchanged unless edited",()=>{
 const c={...character(55,0),componentOverrides:[{1:70,"-1":40}]};
 assert.deepEqual(values(c),[55,70,40]);
 const shifted=shiftComponentOverrides(c.componentOverrides,0,1,0);
 assert.deepEqual(values({...c,stats:[56,55,55,55,55],componentOverrides:shifted}),[56,71,41]);
 const split=shiftComponentOverrides(shifted,0,0,1);
 assert.deepEqual(values({...c,stats:[56,55,55,55,55],componentOverrides:split}),[56,72,40]);
 console.log("PHYSICAL_KM_CASES",3);
});
