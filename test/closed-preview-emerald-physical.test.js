import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { effectiveAttribute, attributeAdjustmentLimit, clampAttributeAdjustment, statPoints } from "../src/karakterFoeertekek.js";
import { skillAttributeBonuses } from "../src/jartassagVisszahatasok.js";
import { spells } from "../src/varazslatAdatok.js";

test("Fizikum parent bonus propagates to Erő and Szívósság while individual bonuses remain independent",()=>{
  const cases=[["Állattenyésztés",5,1,0,0],["Aszkézis",7,2,0,0],["Harcőrület",9,3,0,0],["Úszás",5,1,0,0],["Úszás",7,1,0,1],["Úszás",9,2,0,1],["Kovácsmesterség",7,1,1,0],["Bányászat",5,0,1,0],["Földművelés",5,0,0,1]];
  let count=0;
  for(const base of [39,55,75]) for(const adjustment of [-5,0,5]) for(const [skill,rank,p,s,t] of cases){
    const c={stats:[base,55,55,55,55],adjustments:[adjustment,0,0,0,0],skills:{[skill]:rank},skillEffectBaseline:{}};
    const b=skillAttributeBonuses(c);
    assert.deepEqual([b.Fizikum||0,b["Erő"]||0,b["Szívósság"]||0],[p,s,t],skill);
    assert.deepEqual([0,1,-1].map(d=>effectiveAttribute(c,0,d)),[base+p,base+p+adjustment+s,base+p-adjustment+t],skill);
    assert.deepEqual([0,1,-1].map(d=>effectiveAttribute(JSON.parse(JSON.stringify(c)),0,d)),[base+p,base+p+adjustment+s,base+p-adjustment+t]);
    count++;
  }
  assert.equal(count,81);
});
test("Fizikum base increments and transfers remain correct across hundreds of combinations",()=>{
  let count=0;
  for(const base of [30,39,50,54,55,60,75,80]){
    const cap=attributeAdjustmentLimit(base);
    for(let adjustment=-cap;adjustment<=cap;adjustment++)for(const delta of [-1,0,1]){
      const b=base+delta,a=clampAttributeAdjustment(b,adjustment);
      const c={stats:[b,55,55,55,55],adjustments:[a,0,0,0,0]};
      assert.deepEqual([0,1,-1].map(d=>effectiveAttribute(c,0,d)),[b,b+a,b-a]);count++;
    }
  }
  assert.ok(count>500);
  assert.equal(statPoints(),275);
});
test("All 63 Smaragd and 38 Skarlát spell IDs have unique valid WebP files",()=>{
  const artwork=readFileSync(new URL("../src/magic/standaloneArtwork.js",import.meta.url),"utf8");
  const workshop=readFileSync(new URL("../src/magic/MagicWorkshop.jsx",import.meta.url),"utf8");
  assert.match(artwork,/Smaragd:\s*"magic-emerald"/);
  assert.match(artwork,/Skarlát:\s*"magic-scarlet"/);
  assert.match(workshop,/return spellArt\(spell\) \?\?/);
  for(const [codex,folder,expected] of [["Smaragd","magic-emerald",63],["Skarlát","magic-scarlet",38]]){
    const list=spells.filter(spell=>spell.codex===codex);
    assert.equal(list.length,expected);
    const dir=new URL("../public/"+folder+"/",import.meta.url);
    const hashes=new Set();
    for(const spell of list){
      const image=readFileSync(new URL(spell.id.slice(9)+".webp",dir));
      assert.equal(image.toString("ascii",0,4),"RIFF",spell.id);
      assert.equal(image.toString("ascii",8,12),"WEBP",spell.id);
      hashes.add(createHash("sha256").update(image).digest("hex"));
    }
    assert.equal(hashes.size,expected);
    assert.ok(readdirSync(dir).filter(name=>name.endsWith(".webp")).length>=expected);
  }
});
