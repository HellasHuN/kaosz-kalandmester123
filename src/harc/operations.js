import { withEffectiveStrength } from "../karakterFoeertekek.js";
import { characterSpeed } from "../gyorsasag.js";
import { maxHealth, woundLevel } from "../eletero.js";
import { catalog, readEquipment } from "../felszerelesSzerkesztes.js";
import { advanceFight, interruptFight, queueAction, reactInFight, readFight, substituteAction, undoAction, retimeUnstarted, timing } from "./fight.js";
import { bulkHealth, cancelCasting, settleEffects, hasteAt, woundModifiers } from "./effects.js";
import { validateLoadout, zones } from "./equipment.js";

export function refreshForecast(character,clock) {
  if(!clock.id)return character;
  const state=readFight(character,clock);
  if(!state.events.some(e=>e.status==="pending"&&e.formula)||state.customArmor.some(x=>x.worn))return character;
  const base=characterSpeed(withEffectiveStrength(character)).value;
  if(base==null)return character;
  const wound=state.limitations?woundModifiers(woundLevel(character.currentFp??maxHealth(character),maxHealth(character))).factor:1;
  const speed=Math.ceil(base*wound);
  const updated=retimeUnstarted(state,clock.at,(e,start)=>timing({ speed,action:e.formula.runBlocks ? speed*e.formula.runBlocks : e.formula.action,
    roll:e.formula.roll,physical:e.formula.physical,haste:hasteAt(state,start) }));
  return updated===state?character:{...character,fight:updated};
}
export function advanceCharacter(character,clock,previousAt=clock.at){
  if (previousAt<clock.at) {
    const effects=readFight(character,clock).effects.filter(e=>!e.cancelled);
    const steps=[...new Set(effects.flatMap(e=>e.kind==="haste"?[e.start,e.end]:[e.start]))]
      .filter(at=>Number.isSafeInteger(at)&&at>previousAt&&at<clock.at).sort((a,b)=>a-b);
    for(const at of steps) character=advanceCharacter(character,{...clock,at});
  }
  const before=readFight(character,clock);
  const completed=advanceFight(before,clock.at);
  const pendingSwitch=completed.active && completed.loadouts.find(x=>x.id===completed.active);
  const validated=completed!==before && pendingSwitch && validateLoadout(character,pendingSwitch) ?
    {...completed,active:before.active} : completed;
  return refreshForecast(settleEffects(validated===before?character:{...character,fight:validated},clock),clock);
}
export function updateFight(character,clock,command){
  let s=readFight(character,clock);
  const initial=s;
  let equipment=character.equipment;
  switch(command.op){
    case "health": return refreshForecast(bulkHealth(character,command.amount),clock);
    case "limitations": s={...s,limitations:command.enabled===true}; break;
    case "queue": if(clock.id)s=queueAction(s,clock,command.spec); break;
    case "queueMany": if(clock.id&&Array.isArray(command.specs)&&command.specs.length<=6) {
      const queued=command.specs.reduce((previous,spec)=>queueAction(previous,clock,spec),s);
      if(queued.events.length-s.events.length===command.specs.length)s=queued;
    } break;
    case "substitute": if(clock.id)s=substituteAction(s,clock,command.spec); break;
    case "undo": s=undoAction(s); break;
    case "interrupt": if(clock.id)s=interruptFight(s,clock.at); break;
    case "reaction": if(clock.id)s=reactInFight(s,clock,command); break;
    case "cancelCast": if(clock.id)s=cancelCasting(s,clock.at,command.id); break;
    case "saveLoadout": {
      const row={...command.data,name:command.data?.name?.trim().slice(0,70)};
      if(!row.id||validateLoadout(character,row))break;
      if(s.active===row.id && clock.id) return character;
      if(clock.id&&s.events.some(e=>e.status==="pending"&&e.payload?.loadout===row.id))s=interruptFight(s,clock.at);
      s={...s,loadouts:[...s.loadouts.filter(e=>e.id!==row.id),row]}; break;
    }
    case "switch": {
      const selection=s.loadouts.find(x=>x.id===command.chosen);
      if(!selection||validateLoadout(character,selection)||(!clock.id&&s.active===selection.id))break;
      if(!clock.id) s={...s,active:selection.id};
      else if(Number.isSafeInteger(command.delay)&&command.delay>=0) s=substituteAction(s,clock,{
        id:command.id,label:"Váltás · "+selection.name,delay:command.delay,type:"switch",payload:{loadout:selection.id}});
      break;
    }
    case "wear": {
      const existing=readEquipment(equipment);
      if(!existing.items.some(e=>e.id===command.id&&catalog.get(e.catalogId)?.kind==="armor"))break;
      equipment={...existing,items:existing.items.map(e=>e.id===command.id?{...e,equipped:command.worn===true}:e)};
      if(clock.id)s=interruptFight(s,clock.at);
      break;
    }
    case "zones": {
      if(!readEquipment(equipment).items.some(e=>e.id===command.id&&catalog.get(e.catalogId)?.kind==="armor"))break;
      s={...s,armorZones:{...s.armorZones,[command.id]:command.zones.filter(z=>Object.hasOwn(zones,z))}};break;
    }
    case "customArmor": {
      const {id,name,levels,worn}=command.item;
      if(!id||!name?.trim())break;
      const clean=Object.fromEntries(Object.entries(levels??{}).filter(([z,n])=>Object.hasOwn(zones,z)&&n!==""&&Number.isInteger(+n)&&+n>=0&&+n<=10).map(([z,n])=>[z,+n]));
      s={...s,customArmor:[...s.customArmor.filter(e=>e.id!==id),{id,name:name.trim().slice(0,70),levels:clean,worn:worn===true}]};
      break;
    }
  }
  if(s===initial&&equipment===character.equipment)return character;
  const next={...character,fight:s,...(equipment!==character.equipment&&{equipment})};
  // A 0 szegmenses művelet a jelenlegi pillanatban zárul.
  if(command.op==="queue"&&command.spec?.delay===0||command.op==="switch"&&command.delay===0) return advanceCharacter(next,clock);
  return ["limitations","cancelCast"].includes(command.op) ? refreshForecast(next,clock) : next;
}
