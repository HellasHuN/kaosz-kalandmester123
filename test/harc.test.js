import { test } from "node:test";
import assert from "node:assert/strict";
import { readFight, queueAction, undoAction, advanceFight, interruptFight, delayForReaction, substituteAction, timing, newClock } from "../src/harc/fight.js";
import { bulkHealth, effectFromCast, registerEffect, settleEffects, hasteAt, woundModifiers } from "../src/harc/effects.js";
import { armorZones, validateLoadout } from "../src/harc/equipment.js";

const clock = { id:"s", at:7 };
const c = {id: 55, race:"Ember", stats:[55,60,55,55,50], currentFp:42};
const add = (s, delay, id, type="action", payload) => queueAction(s,clock,{ id, delay, type, label:id, payload });
test("kézi időpontok összeadódnak, a visszavonás és véglegesítés csak a saját függő tervet érinti", () => {
  let s = add(add(add(readFight(c,clock),18,"a"),10,"b"),12,"c");
  assert.deepEqual(s.events.map(x=>x.end), [25,35,47]);
  assert.deepEqual(undoAction(s).events.map(x=>x.end), [25,35]);
  s = advanceFight(s,25);
  assert.equal(s.events[0].status,"done");
  assert.equal(s.events[1].status,"pending");
});
test("új szándék és megszakítás törli a jövőbeli terveket; visszatámadás késleltet", () => {
  let s = add(add(readFight(c, clock),13,"a"),13,"b");
  assert.deepEqual(delayForReaction(s,4).events.map(x=>x.end),[24,37]);
  assert.deepEqual(interruptFight(s).events,[]);
  assert.deepEqual(substituteAction(s,clock,{id:"c",delay:5,label:"Váltás"}).events.map(x=>x.end),[12]);
  assert.deepEqual(advanceFight(s,20).events.filter(x=>x.status==="done").map(x=>x.id),["a"]);
});
test("szabályos k6, gyorsítás, sebküszöb, és fix idő megkülönböztetése", () => {
  assert.equal(timing({speed:4, action:6, roll:3}),13);
  assert.equal(timing({speed:7, action:6, roll:3, haste:1, physical:true}),9);
  assert.equal(timing({speed:7, action:7, roll:6, haste:2, physical:false}),10);
  assert.equal(timing({speed:7, action:0, roll:8}),null);
  assert.deepEqual(woundModifiers(6),{ factor:1.25, combat:-1 });
});
test("varázslat sikere, időzítés, lejárat, egyszeri és korlátos gyógyítás", () => {
  const haste = effectFromCast({id:"a", outcome:"success", previousEp:80,remainingEp:40}, "official:gyorsitas", {target:"self",clock});
  assert.deepEqual([haste.start,haste.end],[9,129]);
  assert.equal(effectFromCast({id:"bad",outcome:"failure"}, "official:gyorsitas", {target:"self",clock}),null);
  let guy = registerEffect(c,haste);
  assert.equal(hasteAt(readFight(guy,clock),8),0);
  assert.equal(hasteAt(readFight(guy,clock),9),1);
  assert.equal(hasteAt(readFight(guy,clock),129),0);
  const heal=effectFromCast({id:"b",outcome:"sikeres létrehozási próba (1 / 70)"}, "official:sebgyogyitas",{target:"self",clock,heal:18});
  guy=registerEffect(guy,heal);
  assert.equal(guy.currentFp,42);
  guy=settleEffects(guy,{...clock,at:11});
  assert.equal(guy.currentFp,55);
  assert.equal(settleEffects({...guy,currentFp:30},{...clock,at:15}).currentFp,30);
  assert.equal(bulkHealth(c,-100).currentFp,0);
});
test("felszerelési kombinációk és több, külön rétegű vért", () => {
  const gear={...c,equipment:{items:[
    {id:"sword",catalogId:"egyenes-kard",quantity:1},
    {id:"shield",catalogId:"tarcsa-pajzs",quantity:1},
    {id:"coat",catalogId:"borvert",quantity:1,equipped:true,values:{armorLevel:3}},
    {id:"metal",catalogId:"mellvert",quantity:1,equipped:true,values:{armorLevel:6}}
  ]}};
  assert.equal(validateLoadout(gear,{name:"Kard",style:"single",primary:"sword"}),"");
  assert.ok(validateLoadout(gear,{name:"Kettős",style:"dual",primary:"sword",off:"sword"}));
  assert.deepEqual(armorZones(gear).chest.map(x=>x.level),[3,6]);
  assert.deepEqual(armorZones(gear).head,[]);
});
test("új helyi jelenet nem visz át korábbi tervet vagy hatást", () => {
  const x = registerEffect({...c, fight:add(readFight(c,clock),5,"a")},{id:"x", kind:"haste",scene:"s",start:7,end:67});
  assert.deepEqual(readFight(x,newClock("other")).events,[]);
  assert.equal(hasteAt(readFight(x,newClock("other")),8),0);
});

test("fegyverváltás időben aktiválódik, és a régi függő terv nem jön vissza", async () => {
  const { updateFight, advanceCharacter }=await import("../src/harc/operations.js");
  let char={...c,equipment:{items:[{id:"sword",catalogId:"egyenes-kard",quantity:1}]}};
  char=updateFight(char,clock,{op:"saveLoadout",data:{id:"a",name:"Kard",style:"single",primary:"sword"}});
  char=updateFight(char,clock,{op:"queue",spec:{id:"old",label:"Régi cselekvés",delay:13}});
  char=updateFight(char,clock,{op:"switch",id:"change",chosen:"a",delay:3});
  assert.deepEqual(char.fight.events.map(e=>e.id),["change"]);
  assert.equal(advanceCharacter(char,{...clock,at:9}).fight.active,null);
  assert.equal(advanceCharacter(char,{...clock,at:10}).fight.active,"a");
});
test("félbeszakadt gyógyítás nem ír ÉP-t jóvá", async () => {
  const { updateFight, advanceCharacter }=await import("../src/harc/operations.js");
  const spell=effectFromCast({id:"cast",outcome:"success"}, "official:sebgyogyitas",{target:"self",clock,heal:5});
  const prepared=registerEffect(c,spell);
  const stopped=updateFight(prepared,{...clock,at:8},{op:"cancelCast",id:"cast"});
  assert.equal(stopped.fight.effects[0].cancelled,true);
  assert.equal(advanceCharacter(stopped,{...clock,at:13}).currentFp,42);
});
test("Visszatámadás korlát: 10 szegmens és ellenfelenként korlátozott alkalom", async () => {
  const {reactInFight}=await import("../src/harc/fight.js");
  const pending=add(readFight(c,clock),18,"a");
  const reacted=reactInFight(pending,clock,{id:"r",target:"Őr",rank:1,speed:4});
  assert.equal(reacted.events[0].end,29);
  assert.equal(reactInFight(reacted,{...clock,at:15},{id:"r2",target:"Másik",rank:1,speed:4}),reacted);
  assert.equal(reactInFight(reacted,{...clock,at:23},{id:"r2",target:"Őr",rank:1,speed:4}),reacted);
  assert.notEqual(reactInFight(reacted,{...clock,at:23},{id:"r3",target:"Másik",rank:1,speed:4}),reacted);
});

test("aktív Gyorsítás módosítja az el nem kezdett automatikus tervet, de nem a kézi időtartamot", async () => {
  const { refreshForecast }=await import("../src/harc/operations.js");
  let s=readFight(c,clock);
  s=queueAction(s,clock,{id:"a",label:"Kézi",delay:5});
  s=queueAction(s,clock,{id:"b",label:"Automatikus",delay:13,formula:{action:3,roll:3,physical:false}});
  const char=registerEffect({...c,fight:s},{id:"x",kind:"haste",scene:"s",start:9,end:69});
  const updated=refreshForecast(char,clock).fight;
  assert.deepEqual(updated.events.map(x=>[x.start,x.end]),[[7,12],[12,21]]);
});
