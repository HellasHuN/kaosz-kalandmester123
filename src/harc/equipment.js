import { catalog, readEquipment } from "../felszerelesSzerkesztes.js";
import { withEffectiveStrength } from "../karakterFoeertekek.js";

export const zones = {
  head:"Fej",neck:"Nyak",chest:"Mellkas",back:"Hát",rightShoulder:"Jobb váll",leftShoulder:"Bal váll",
  rightUpper:"Jobb felkar",leftUpper:"Bal felkar",rightForearm:"Jobb alkar",leftForearm:"Bal alkar",
  rightHand:"Jobb kéz",leftHand:"Bal kéz",rightLeg:"Jobb láb",leftLeg:"Bal láb",
};
const all=Object.keys(zones);
// Csak az egyértelműen igazolt, önálló darabokat jelöljük automatikusan.
export const defaultArmor = { nemezvert:["chest","back"],borvert:["chest"],"szegecselt-borvert":["chest"],
  mellvert:["chest"],borsisak:["head"],"nyitott-femsisak":["head"],"lovagi-sisak":["head"],csatapancel:all };
export const gearRows = c => readEquipment(c.equipment).items.filter(item=>item.quantity>0 && catalog.has(item.catalogId));
export function stat(entry,key) {
  const raw=catalog.get(entry?.catalogId)?.stats?.[key], selected=entry?.values?.[key];
  if (Number.isFinite(raw)) return raw;
  return Array.isArray(raw) && selected!==null && selected!=="" && Number.isFinite(Number(selected)) && Number(selected)>=raw[0] && Number(selected)<=raw[1] ? Number(selected) : null;
}
export function armorZones(c,state=c.fight??{}) {
  const entries = gearRows(c).filter(e=>e.equipped && catalog.get(e.catalogId).kind==="armor");
  const result = Object.fromEntries(all.map(zone=>[zone,[]]));
  for(const item of entries){
    const map=state.armorZones?.[item.id]??defaultArmor[item.catalogId]??[];
    if(!Array.isArray(map)) continue;
    for(const z of map) if(Object.hasOwn(zones,z)) result[z].push({label:catalog.get(item.catalogId).name,level:stat(item,"armorLevel")});
  }
  for(const item of Array.isArray(state.customArmor)?state.customArmor:[]) if(item.worn) for(const [z,level] of Object.entries(item.levels??{})) {
    if(Object.hasOwn(zones,z) && Number.isInteger(level) && level>=1 && level<=10) result[z].push({label:item.name,level});
  }
  return result;
}
const definitelyTwoHands = /^(hosszu-ij|visszacsapo-ij|kittaran-ij|(?:pancelzuzo-)?szamszerij|ketkezes-csatabard|pika)$/;
export function validateLoadout(c,{name,style,primary,off}) {
  if(!name?.trim() || !["single","shield","dual","twohand","unarmed"].includes(style)) return "Adj meg nevet és összeállítást.";
  if(style==="unarmed") return "";
  const gear=gearRows(c);
  const first=gear.find(x=>x.id===primary && catalog.get(x.catalogId).kind==="weapon");
  if(!first)return "Válassz a karakternél lévő fegyverekből.";
  const effective=withEffectiveStrength(c);
  const strength=Number(effective.stats?.[0]??0)+Number(effective.adjustments?.[0]??0);
  const canOneHand = e => !definitelyTwoHands.test(e.catalogId) &&
      (stat(e,"oneHandMinStrength")==null || strength>=stat(e,"oneHandMinStrength"));
  if(stat(first,"requiredStrength")>strength) return "A fegyverhez nem elég az Erő.";
  if(style!=="twohand" && !canOneHand(first))return "Ez a fegyver egy kézben nem használható.";
  if(style==="shield" || style==="dual"){
    const other=gear.find(x=>x.id===off && catalog.get(x.catalogId).kind===(style==="shield"?"shield":"weapon"));
    if(!other)return "Válassz megfelelő tárgyat a másik kézbe.";
    if(first.id===other.id && Number(first.quantity)<2)return "Ugyanazt a példányt nem használhatod mindkét kézben.";
    if(style==="dual" && (!canOneHand(other) || stat(other,"requiredStrength")>strength))return "A mellékfegyver egy kézben nem használható.";
  }
  return "";
}
