import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { attributes, effectiveAttribute, characterStats, characterAdjustments, attributeAdjustmentLimit, clampAttributeAdjustment, shiftComponentOverrides, races, statLimits, perceptionLimits, statPoints, allocateStartingStats } from "../src/karakterFoeertekek.js";
import { readCharacters, writeCharacters } from "../src/karakterMentes.js";
import { skillAttributeBonuses } from "../src/jartassagVisszahatasok.js";
const source=readFileSync(new URL("../src/App.jsx",import.meta.url),"utf8");
const first=source.indexOf("  function changeStat(index, amount) {");
const last=source.indexOf("  function changeGrandparent(",first);
assert.ok(first>=0 && last>first);
const handlers=source.slice(first,last);
const makeEditor=new Function("initial","attributeAdjustmentLimit","clampAttributeAdjustment","shiftComponentOverrides", `
let stats=[...initial.stats], adjustments=[...initial.adjustments], componentDraft=initial.componentOverrides||[];
const race=initial.race, limits=initial.limits, kmSheet=initial.kmSheet||false;
let pending=[];
const setStats=v=>{pending.push(()=>{stats=v})}, setAdjustments=v=>{pending.push(()=>{adjustments=v})}, setComponentDraft=f=>{const v=f(componentDraft);pending.push(()=>{componentDraft=v})};
${handlers}
const run=(fn,...args)=>{fn(...args);const batch=pending;pending=[];for(const commit of batch)commit();};
return { changeStat:(...args)=>run(changeStat,...args),changeAdjustment:(...args)=>run(changeAdjustment,...args), snapshot:()=>({stats:[...stats],adjustments:[...adjustments],componentOverrides:componentDraft}) };
`);
const getValues=(c,i)=>[0,1,-1].map(d=>effectiveAttribute(c,i,d));
const cases=[["Állattenyésztés","Bányászat","Földművelés"],["Akrobatika","Bűvészet","Visszatámadás"],["Hallgatózás","Számtan","Emberismeret"],["Esszenciafelszabadítás","Meditáció","Esszenciakontroll"],[]];
function editor(i, overrides=[], kmSheet=false){return makeEditor({race:"Ember",stats:[55,55,55,55,55],adjustments:[0,0,0,0,0],componentOverrides:overrides,limits:statLimits(races.Ember,100,perceptionLimits.Ember.range),kmSheet},attributeAdjustmentLimit,clampAttributeAdjustment,shiftComponentOverrides);}
for(const [i,[name,active,passive]] of attributes.entries()){
 test(name+" — real App handlers, +/− base, both transfers, boundary, no other row changes, storage",()=>{
  const e=editor(i);const values=()=>getValues(e.snapshot(),i);
  assert.deepEqual(values(),[55,55,55]);
  e.changeStat(i,1);assert.deepEqual(values(),[56,56,56]);
  e.changeStat(i,-1);assert.deepEqual(values(),[55,55,55]);
  e.changeAdjustment(i,1);assert.deepEqual(values(),[55,56,54]);
  e.changeAdjustment(i,-1);assert.deepEqual(values(),[55,55,55]);
  e.changeAdjustment(i,-1);assert.deepEqual(values(),[55,54,56]);
  for(let n=0;n<20;n++) e.changeAdjustment(i,-1);
  assert.deepEqual(values(),[55,44,66]);
  e.changeAdjustment(i,-1);assert.deepEqual(values(),[55,44,66]);
  for(let n=0;n<30;n++) e.changeAdjustment(i,1);
  assert.deepEqual(values(),[55,66,44]);
  e.changeStat(i,-1);assert.deepEqual(values(),[54,64,44]); // clamp to floor(54/5)=10
  for(let j=0;j<5;j++)if(j!==i)assert.deepEqual(getValues(e.snapshot(),j),[55,55,55]);
  const c={id:123,name:"Audit",race:"Ember",age:25,...e.snapshot()};
  let raw=null;const storage={getItem:()=>raw,setItem:(_,v)=>{raw=v}};
  assert.ok(writeCharacters(storage,[c],null)); const loaded=readCharacters(storage,["Ember"]);
  assert.equal(loaded.blocked,false);assert.deepEqual(getValues(loaded.characters[0],i),[54,64,44]);
  for(let n=0;n<200;n++)e.changeStat(i,1);
  assert.equal(e.snapshot().stats[i],statLimits(races.Ember,100,perceptionLimits.Ember.range)[i][1]);
  for(let n=0;n<200;n++)e.changeStat(i,-1);
  assert.equal(e.snapshot().stats[i],statLimits(races.Ember,100,perceptionLimits.Ember.range)[i][0]);
 });
 test(name+" — KM absolute override follows edited base and split",()=>{
  const overrides=Array(5).fill(null);overrides[i]={1:70,"-1":40};const e=editor(i,overrides,true);
  e.changeStat(i,1);assert.deepEqual(getValues(e.snapshot(),i),[56,71,41]);
  e.changeAdjustment(i,1);assert.deepEqual(getValues(e.snapshot(),i),[56,72,40]);
  assert.deepEqual(overrides[i],{1:70,"-1":40});
 });
 if(cases[i].length) test(name+" — skill bonus audit",()=>{
  const c={stats:[55,55,55,55,55],adjustments:[0,0,0,0,0],skillEffectBaseline:{},skills:{}};
  for(let d=0;d<3;d++){
   const skill=cases[i][d];if(!skill)continue;
   const boosted={...c,skills:{[skill]:5}};const bonuses=skillAttributeBonuses(boosted);
   assert.equal(bonuses[attributes[i][d]],1,skill);
   const v=getValues(boosted,i);
   if(d===0){
    assert.equal(v[0],56);console.log("AUDIT_SKILL_PARENT",name,JSON.stringify(v));
   }else{assert.equal(v[d],56);assert.equal(v[0],55);assert.equal(v[d===1?2:1],55);}
   assert.deepEqual(getValues({...boosted,skillEffectBaseline:boosted.skills},i),[55,55,55]);
  }
 });
}
test("all 16 race adult allocations total 275 and stay in bounds",()=>{
 for(const [race,limits] of Object.entries(races)){
  const bounds=statLimits(limits,100,perceptionLimits[race].range);
  const a=allocateStartingStats(bounds,statPoints(),perceptionLimits[race].suggested);
  assert.equal(a.reduce((s,n)=>s+n,0),275,race);
  assert.ok(a.every((v,i)=>v>=bounds[i][0]&&v<=bounds[i][1]),race);
 }
});
