import { maxHealth } from "../eletero.js";
import { readFight } from "./fight.js";

export function woundModifiers(level) {
  return level>=9 ? { factor:1.5, combat:-3 } : level>=6 ? { factor:1.25, combat:-1 } : { factor:1, combat:0 };
}

export function bulkHealth(character, amount) {
  const max=maxHealth(character);
  const current=character.currentFp??max;
  if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(current)) return character;
  const after=Math.max(0,Math.min(max,current+amount));
  return after===current ? character : { ...character,currentFp:after };
}

export function effectFromCast(record, spell, {target,clock,heal}) {
  if (target!=="self" || !record?.id || record.status==="pending" ||
      !/^(?:success$|sikeres létrehozási próba|Kézzel elbírált siker|Kézi KM-elbírálás)/i.test(record.outcome??"")) return null;
  const scene=clock?.id??null;
  if (spell==="official:gyorsitas" && scene) {
    const units=((record.previousEp??0)-(record.remainingEp??0))/20;
    const start=clock.at+2+(record.delayedBy??0),end=start+units*60;
    if (!Number.isSafeInteger(units) || units<1 || !Number.isSafeInteger(end)) return null;
    return { id:record.id,kind:"haste",scene,start,end,castAt:clock.at };
  }
  if (spell==="official:sebgyogyitas" && Number.isSafeInteger(heal) && heal>0 && heal<=30) {
    const start=scene ? clock.at+4+(record.delayedBy??0) : 0;
    return { id:record.id,kind:"heal",scene,start,amount:heal,castAt:clock?.at??null };
  }
  return null;
}
export function registerEffect(character,effect) {
  if (!effect || character.fight?.effects?.some(x=>x.id===effect.id)) return character;
  const s=readFight(character,{id:effect.scene,at:0});
  return { ...character,fight:{ ...s,effects:[...s.effects,effect] } };
}
export function settleEffects(character,clock) {
  // A jeleneten kívüli és a jelenetbeli gyógyulás egyaránt egyszer könyvelődik.
  const stored=character.fight;
  if (!Array.isArray(stored?.effects)) return character;
  let updated=character;
  const effects=stored.effects.map(e=>{
    if(e.kind!=="heal" || e.scene!==clock.id || e.applied || e.cancelled || e.start>clock.at) return e;
    const before=updated.currentFp??maxHealth(updated);
    updated=bulkHealth(updated,e.amount);
    return { ...e,applied:true,actual:(updated.currentFp??maxHealth(updated))-before };
  });
  return effects.every((x,i)=>x===stored.effects[i]) ? character : { ...updated,fight:{ ...stored,effects} };
}
export function cancelCasting(state,at,id) {
  const effects=state.effects.map(e => e.id===id && e.start>at && !e.cancelled ? {...e,cancelled:true} : e);
  return effects.every((x,i)=>x===state.effects[i]) ? state : {...state,effects};
}
// Egyidőben két erősségfokozat: a harmadik csak a későbbi lejáratot hosszabbíthatja.
export function hasteAt(state,at) {
  const slots=[];
  const casts=state.effects.filter(e=>e.kind==="haste" && !e.cancelled && e.start<=at).sort((a,b)=>a.start-b.start);
  for(const effect of casts){
    for(let i=slots.length-1;i>=0;i--) if(slots[i]<=effect.start) slots.splice(i,1);
    if(slots.length<2) slots.push(effect.end);
    else {
      const index=slots[0]>=slots[1]?0:1;
      slots[index]=Math.max(slots[index],effect.end);
    }
  }
  return slots.filter(end=>end>at).length;
}
