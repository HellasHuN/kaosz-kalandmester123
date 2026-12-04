export const emptyClock = Object.freeze({ id: null, at: 0 });
const integer = n => Number.isSafeInteger(n) && n >= 0;
const valid = events => Array.isArray(events) ? events.filter(e => typeof e?.id === "string" && integer(e.end) && integer(e.start) && ["pending","done","interrupted"].includes(e.status)) : [];
export function newClock(id) { return { id, at:0 }; }
export function readFight(character, clock = emptyClock) {
  const saved = character.fight ?? {};
  const same = saved.scene === clock.id;
  return { scene:clock.id, events:same ? valid(saved.events) : [], effects:same && Array.isArray(saved.effects) ? saved.effects : [],
    loadouts:Array.isArray(saved.loadouts) ? saved.loadouts : [], active:saved.active ?? null,
    armorZones:saved.armorZones && typeof saved.armorZones === "object" ? saved.armorZones : {},
    customArmor:Array.isArray(saved.customArmor) ? saved.customArmor : [], limitations:saved.limitations !== false,
    undo:same && Array.isArray(saved.undo) ? saved.undo : null };
}
export function queueAction(state, clock, spec) {
  if (!integer(spec.delay) || !spec.id || !spec.label?.trim() || state.events.some(x=>x.id===spec.id)) return state;
  const start = spec.parallel ? clock.at : Math.max(clock.at, ...state.events.filter(x=>x.status==="pending" && !x.parallel).map(x=>x.end));
  const end = start + spec.delay;
  if (!integer(end)) return state;
  return { ...state, events:[...state.events,{ id:spec.id,label:spec.label.trim(),start,end,type:spec.type??"action",
    ...(spec.parallel && {parallel:true}),...(spec.formula&&{formula:spec.formula}),payload:spec.payload,status:"pending" }], undo:state.events };
}
export function undoAction(state) {
  if (!state.undo) return state;
  return { ...state, events:state.undo, undo:null };
}
export function interruptFight(state, at, preserveActive = false) {
  if (!state.events.some(x=>x.status==="pending")) return state;
  const events = state.events.flatMap(e => e.status!=="pending" || (preserveActive && e.start<at) ? [e]
    : e.start < at ? [{ ...e,status:"interrupted",end:at }] : []);
  return { ...state,events,undo:state.events };
}
export function substituteAction(state,clock,spec) {
  const lowered = interruptFight(state,clock.at);
  const added = queueAction(lowered,clock,spec);
  return added===lowered ? state : { ...added,undo:state.events };
}
export function delayForReaction(state,delay) {
  if (!Number.isSafeInteger(delay) || delay < 1 || delay > 5 || !state.events.some(x=>x.status==="pending")) return state;
  const first = state.events.find(x=>x.status==="pending");
  if (state.events.some(x=>x.status==="pending" && !integer(x.end+delay))) return state;
  return { ...state,events:state.events.map(e => e.status!=="pending" ? e : { ...e,end:e.end+delay,start:e===first ? e.start : e.start+delay }),undo:null };
}
export function advanceFight(state, at) {
  if (!integer(at)) return state;
  let active=state.active, dirty=false;
  const due = state.events.filter(e=>e.status==="pending" && e.end<=at).sort((a,b)=>a.end-b.end);
  for(const e of due) if(e.type==="switch") active=e.payload?.loadout??null;
  const events = state.events.map(e => {
    if (e.status!=="pending" || e.end>at) return e;
    dirty=true;
    return {...e,status:"done"};
  });
  return !dirty ? state : { ...state,events,active,undo:null };
}
export function timing({speed,action,roll,haste=0,physical=false}) {
  if (![speed,action].every(integer) || !Number.isInteger(roll) || roll<1 || roll>6 || ![0,1,2].includes(haste)) return null;
  const result = Math.ceil(speed/(2**haste)) + (physical ? Math.ceil(action/(2**haste)) : action) +
    (haste===2 ? 1 : Math.ceil(roll/(2**haste)));
  return integer(result) ? result : null;
}

export function reactInFight(state,clock,{id,target,rank,speed}) {
  if(!id||!target||!Number.isInteger(rank)||rank<1||rank>10||!Number.isInteger(speed)||speed<1||speed>5)return state;
  const key=target.trim().toLocaleLowerCase("hu");
  const history=state.events.filter(e=>e.type==="reaction");
  const max=rank<5?1:rank-3;
  if(history.filter(e=>e.payload?.target===key).length>=max||history.some(e=>clock.at-e.end<10))return state;
  const delayed=delayForReaction(state,speed);
  return {...delayed,events:[...delayed.events,{id,label:"Visszatámadás · "+target.trim(),start:clock.at,end:clock.at,
    type:"reaction",status:"done",payload:{target:key}}],undo:null};
}

// Már megkezdett vagy lezárt műveletet nem számolunk visszamenőleg.
export function retimeUnstarted(state,at,quote) {
  let prev=at, dirty=false;
  const events=state.events.map(event=>{
    if(event.status!=="pending")return event;
    if(event.start<at){
      if(!event.parallel)prev=Math.max(prev,event.end);
      return event;
    }
    const start=event.parallel?event.start:Math.max(at,prev);
    const calculated=event.formula ? quote(event,start) : null;
    const end=start+(integer(calculated)?calculated:event.end-event.start);
    if(!event.parallel)prev=end;
    if(start===event.start&&end===event.end)return event;
    dirty=true;return {...event,start,end};
  });
  return dirty?{...state,events,undo:null}:state;
}
