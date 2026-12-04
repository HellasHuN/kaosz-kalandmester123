import test from "node:test";
import assert from "node:assert/strict";
import { readDesk, changeScene, putEvent, putEncounter, playerSegments, encounterSegments, putRoute, bestiaryEntries, validImage, sourceBestiary } from "../src/km/desk.js";
import { readAdventure } from "../src/teszt/localAdventure.js";

test("régi mentés megmarad, új jelenet erősíti a típust és a napot",()=>{
  const data={notes:"régi",messages:[],bestiary:[{id:"s",name:"Saját lény",type:"Állat"}]};
  const a=readAdventure({getItem:()=>JSON.stringify(data)});
  assert.equal(a.notes,"régi");
  const initial=readDesk(a);
  assert.equal(initial.title,"A ködbe veszett fogadó");
  const scene=changeScene(initial,{title:" Határ ",place:"Vár",day:"5",weather:"Eső",time:"Alkonyat",status:"paused"});
  assert.equal(scene.title,"Határ");assert.equal(scene.day,5);assert.equal(scene.status,"paused");
  assert.equal(changeScene(scene,{title:"H",day:"0",status:"running"}),scene);
});
test("NPC és ellenfél csak KM láthatósági döntéssel kerül a játékos idővonalára",()=>{
  let t=putEncounter(readDesk({}),{id:"x",name:"Kereskedő",kind:"npc",visible:true,segment:8,hp:3,maxHp:5});
  t=putEncounter(t,{id:"y",name:"Őr",kind:"enemy",visible:true,segment:12});
  t=putEncounter(t,{id:"z",name:"Titkos",kind:"npc",visible:false,segment:7});
  assert.equal(encounterSegments(t).length,3);
  assert.deepEqual(playerSegments([],t),[]);
  assert.deepEqual(playerSegments([], {...t,showNpc:true}).map(x=>x.name),["Kereskedő"]);
  assert.deepEqual(playerSegments([], {...t,showNpc:true,showEnemies:true}).map(x=>x.name),["Kereskedő","Őr"]);
  assert.equal(putEncounter(t,{id:"aa",name:"Hiba",kind:"npc",hp:8,maxHp:5}),t);
});
test("esemény: KM rögzíti és kézzel zárja le; hiányzó útvonalvégpont elutasítva",()=>{
  let t=putEvent(readDesk({}),{id:"E",title:"Hajnali érkezés",segment:12,status:"planned"});
  assert.equal(t.events[0].segment,12);
  t=putEvent(t,{...t.events[0],status:"done"});
  assert.equal(t.events.length,1);assert.equal(t.events[0].status,"done");
  assert.equal(putRoute(t,{id:"R",title:"Út",from:"a",to:"b"},[{id:"a"}]),t);
  assert.equal(putRoute(t,{id:"R",title:"Út",from:"a",to:"b"},[{id:"a"},{id:"b"}]).routes.length,1);
});
test("15 könyvi hivatkozás kereshető, nem írja felül a saját lényeket",()=>{
  assert.equal(sourceBestiary.length,15);
  assert.equal(bestiaryEntries([],{query:"fagy",origin:"book"})[0].name,"Fagydémon");
  assert.deepEqual(bestiaryEntries([{id:"a",name:"Kutya",type:"Állat",rating:"3",favorite:"yes"}],{origin:"own",rating:"3",favorite:true}).map(x=>x.id),["a"]);
  assert.equal(validImage("javascript:alert(1)"),false);
  assert.equal(validImage("data:image/svg+xml;base64,abc"),false);
});
