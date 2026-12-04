import test from "node:test";
import assert from "node:assert/strict";
import { approveFreeEffect, submitFreeRequest, validFreeRequests } from "../src/magic/freeWorkshop.js";
import { readMagic } from "../src/magiaSzabalyok.js";

test("Theory limits patterns while custom designs can be submitted and priced without it", () => {
  const skills = {"Mágiahasználat (szabad)": 3};
  const character = { skills };
  const magic = readMagic(character);
  const own = { id:"unique", name:"Saját", description:"Köd", equivalent:false, patternIds:[] };
  const pending = submitFreeRequest(character,magic,own);
  assert.ok(validFreeRequests(pending.freeEffectRequests));
  assert.equal(approveFreeEffect(character,pending,own,{ep:3,difficulty:2},false),pending);
  const approved = approveFreeEffect(character,pending,own,{ep:3,difficulty:2},true);
  assert.equal(approved.freeEffects[0].ep,3);
  assert.deepEqual(approved.acquisitions,[]);
  const pattern = {...own,equivalent:true,patternIds:["official:varazstargy-kotese"]};
  assert.equal(submitFreeRequest(character,magic,pattern),magic);
  const trained = {skills:{...skills,Mágiaelmélet:1}};
  const matched = submitFreeRequest(trained,magic,pattern);
  const final = approveFreeEffect(trained,matched,pattern,{ep:0,difficulty:1},true);
  assert.deepEqual([final.freeEffects[0].ep,final.freeEffects[0].difficulty],[6,3]);
});
