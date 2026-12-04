import { useEffect, useRef, useState } from "react";
import { Shield, Swords } from "lucide-react";
import { catalog } from "../felszerelesSzerkesztes.js";
import { withEffectiveStrength } from "../karakterFoeertekek.js";
import { characterSpeed } from "../gyorsasag.js";
import { maxHealth, woundLevel } from "../eletero.js";
import { weaponRanks, baseSkillName } from "../jartassagSzakosodasok.js";
import { armorZones, defaultArmor, gearRows, stat, validateLoadout, zones } from "./equipment.js";
import { hasteAt, woundModifiers } from "./effects.js";
import { readFight, timing } from "./fight.js";
import "./harc.css";

const uid = () => crypto.randomUUID();
const styles = { single:"Egy fegyver",shield:"Kard és pajzs",dual:"Két fegyver",twohand:"Kétkezes",unarmed:"Fegyvertelen" };
const actions = { generic:"Egyéb cselekvés", strike:"Fegyveres cselekvés", call:"Rövid szó, kiáltás", draw:"Fegyver előhúzása",
  ready:"Lőfegyver előkészítése", run:"Futás (jó, sík úton)", defend:"Védekező harc", "skill:Fájdalomdüh":"Fájdalomdüh" };
const int = value => String(value).trim()!=="" && Number.isSafeInteger(Number(value)) ? Number(value) : null;
const safeLabel = (label,max=120) => String(label??"").trim().slice(0,max);
const hasRank=(c,key)=>Object.entries(c.skills??{}).some(([name,rank])=>Number(rank)>0&&baseSkillName(name)===key);

function Health({ character, send }) {
  const max=maxHealth(character);
  const hp=character.currentFp??max;
  const level=woundLevel(hp,max);
  const [damage,setDamage]=useState("");
  return <section className="general-frame general-health fight-card" aria-label="Életerő">
    <div className="general-health-top">
      <h2><i className="general-icon" aria-hidden="true">♥</i> Életerő (ÉP)</h2>
      <button className="general-frame general-minus" type="button" disabled={!send||hp<=0} aria-label="Életerő csökkentése" onClick={()=>send({op:"health",amount:-1})}>−</button>
      <output className="general-frame" aria-live="polite">{hp} / {max} ÉP</output>
      <button className="general-frame general-plus" type="button" disabled={!send||hp>=max} aria-label="Életerő növelése" onClick={()=>send({op:"health",amount:1})}>+</button>
    </div>
    <div className="general-wounds"><span>Sebszint: {level??"—"} / 10</span>
      <ol aria-label="Sebszint-skála">{Array.from({length:10},(_,i)=><li className={i<level?"reached":undefined} key={i}>{i+1}</li>)}</ol>
    </div>
    <form className="fight-row fight-damage" onSubmit={e=>{e.preventDefault();const n=int(damage);if(n>0&&send){send({op:"health",amount:-n});setDamage("");}}}>
      <label>Sebzés (ÉP)<input type="number" min="1" step="1" value={damage} onChange={e=>setDamage(e.target.value)} /></label>
      <button type="submit" disabled={!send||!(int(damage)>0)||hp<=0}>Jóváhagyás</button>
    </form>
  </section>;
}

function Timeline({ character, others, state, clock }) {
  const scroll=useRef(null);
  const own=state.events;
  const rows=[...own.map(e=>({...e,name:character.name,self:true})),...others.flatMap(o=>{
    const f=readFight(o,clock);
    return f.events.filter(e=>e.status==="pending").map(e=>({...e,name:o.name,self:false,id:o.id+":"+e.id}));
  })];
  const effects=state.effects.flatMap(e=> e.cancelled ? [] : e.kind==="haste" ? [
    {id:e.id+":start",title:"Gyorsítás kezdete",at:e.start},{id:e.id+":end",title:"Gyorsítás lejárata",at:e.end}
  ] : [{id:e.id,title:"Sebgyógyítás",at:e.start}]);
  const start=Math.max(0,clock.at-3);
  const end=Math.min(start+120,Math.max(start+10,clock.at,...rows.map(e=>e.end),...effects.map(e=>e.at)));
  const points=Array.from({length:end-start+1},(_,i)=>start+i);
  useEffect(()=>{const el=scroll.current;if(el) el.scrollLeft=0;},[start]);
  return <>
    <div className="fight-timeline" ref={scroll} role="region" aria-label="Vízszintes szegmens-idővonal" tabIndex={0}>
      <div className="fight-track" style={{"--cells":points.length}}>
        {points.map(n=><div className="fight-tick" key={n} data-now={clock.at===n}>
          <div className="fight-badges">
            {effects.filter(e=>e.at===n).map(e=><span className="fight-badge fight-effect" key={e.id} title={e.title} aria-label={e.title}>✦</span>)}
            {rows.filter(e=>e.end===n&&e.status!=="interrupted").map(e=><span className="fight-badge" data-pending={e.status==="pending"} data-own={e.self} key={e.id} title={e.name+" · "+e.label}>{[...(e.name??"?")][0]??"?"}</span>)}
          </div>
          <strong aria-current={clock.at===n?"step":undefined}>{n}</strong>
        </div>)}
      </div>
    </div>
    <p className="fight-note">Itt tartunk: <strong>{clock.at}. szegmens</strong> · A halvány jelölések még tervek.</p>
    {own.some(e=>e.status==="pending")&&<ul className="fight-plans" aria-label="Saját tervezett cselekvések">{own.filter(e=>e.status==="pending").map(e=>
      <li key={e.id}><span>{e.label}</span><small>{e.start} → {e.end}. szegmens</small></li>)}</ul>}
    {effects.some(e=>e.at>clock.at)&&<ul className="fight-plans" aria-label="Mágia események">
      {effects.filter(e=>e.at>=clock.at).map(e=><li key={e.id}><span>{e.title}</span><small>{e.at}. szegmens</small></li>)}</ul>}
    {own.some(e=>e.status!=="pending")&&<details><summary>Befejezett és megszakadt műveletek</summary><ul className="fight-plans">{own.filter(e=>e.status!=="pending").slice(-16).reverse().map(e=><li key={e.id}><span>{e.label}{e.status==="interrupted"?" · megszakadt":""}</span><small>{e.end}. szegmens</small></li>)}</ul></details>}
  </>;
}

function Segments({ character, others, clock, state, send, scene }) {
  const [mode,setMode]=useState("manual");
  const [kind,setKind]=useState("generic");
  const [name,setName]=useState("");
  const [amount,setAmount]=useState("");
  const [roll,setRoll]=useState("");
  const [at,setAt]=useState("");
  const [distance,setDistance]=useState("");
  const [target,setTarget]=useState("");
  const [parallel,setParallel]=useState(false);
  const [change,setChange]=useState(false);
  const [quick,setQuick]=useState(false);
  const [alsoOff,setAlsoOff]=useState(false);
  const [count,setCount]=useState("3");
  const [error,setError]=useState("");
  const equipment=gearRows(character);
  const loadout = state.loadouts.find(x=>x.id===state.active);
  const weapon = validateLoadout(character,loadout??{}) ? null : equipment.find(x=>x.id===loadout?.primary);
  const off = equipment.find(x=>x.id===loadout?.off);
  const effective=withEffectiveStrength(character);
  const speed = characterSpeed(effective);
  const wound=state.limitations ? woundModifiers(woundLevel(character.currentFp??maxHealth(character),maxHealth(character))) : woundModifiers(0);
  const personal = speed.value==null ? null : Math.ceil(speed.value*wound.factor);
  const haste=hasteAt(state,clock.at);
  const skills = [...new Set(Object.entries(character.skills??{}).filter(([,n])=>Number(n)>0).map(([name])=>baseSkillName(name)))].sort((a,b)=>a.localeCompare(b,"hu"));
  const skillActions=Object.fromEntries(skills.map(s=>["skill:"+s,s]));
  const actionList={...actions,...skillActions};
  let actionTime = int(amount);
  if (kind==="call" || kind==="defend") actionTime=0;
  if (kind==="skill:Fájdalomdüh") actionTime=1;
  if (kind==="ready") actionTime=stat(weapon,"preparation");
  if (kind==="strike"){
    actionTime=stat(weapon,"speed");
    if (actionTime!=null && loadout?.style==="dual" && alsoOff) {
      const both=stat(off,"speed");
      const known=Object.entries(character.skills??{}).some(([key,v])=>v>0&&key.startsWith("Két fegyver használata"));
      actionTime=both!=null&&known&&(actionTime+both<=15 || Number(effective.stats?.[0]??0)+Number(effective.adjustments?.[0]??0)>80) ? actionTime+both : null;
    }
    if (actionTime!=null && loadout?.style==="shield" && alsoOff) {
      const both=stat(off,"speed");
      actionTime=both!=null&&off?.catalogId!=="paveze"&&hasRank(character,"Pajzshasználat") ? actionTime+both : null;
    }
  }
  if(kind==="run" && personal!=null && int(distance)>0 && int(distance)%10===0) actionTime=personal*int(distance)/10;
  if(kind==="draw" && !(actionTime>=1&&actionTime<=10))actionTime=null;
  const uncertainArmor=state.customArmor.some(x=>x.worn);
  const automaticSpeed=uncertainArmor ? null : personal;
  const predictBase = kind==="call" || change || parallel ? clock.at : Math.max(clock.at,...state.events.filter(e=>e.status==="pending"&&!e.parallel).map(e=>e.end));
  const forecastHaste=hasteAt(state,predictBase);
  const delay=kind==="call" ? 0 : mode==="manual"? int(amount) : timing({speed:automaticSpeed,action:actionTime,roll:forecastHaste===2?1:int(roll),haste:forecastHaste,physical:quick&&kind!=="run"});
  const label=safeLabel(kind==="generic"?(name||"Egyéb cselekvés"):actionList[kind]);
  const formula=mode==="auto"&&kind!=="call"&&actionTime!=null?{action:actionTime,roll:forecastHaste===2 ? (int(roll)??1) : int(roll),
    physical:quick&&kind!=="run",...(kind==="run"&&int(distance)>0&&{runBlocks:int(distance)/10})}:undefined;
  function rollAhead(){
    const total=int(count);
    if(!(total>=1&&total<=6)||!label||!Number.isSafeInteger(actionTime)||automaticSpeed==null)return;
    let start=predictBase;
    const specs=Array.from({length:total},()=>{
      const k6=1+Math.floor(Math.random()*6);
      const n=timing({speed:automaticSpeed,action:actionTime,roll:k6,haste:hasteAt(state,start),physical:quick&&kind!=="run"});
      start+=n;
      return {id:uid(),label,delay:n,formula:{...formula,roll:k6}};
    });
    post({op:"queueMany",specs});
  }
  const capacity=state.events.some(e=>e.status==="pending");
  const reactionLevel=Object.entries(character.skills??{}).reduce((max,[key,v])=>baseSkillName(key)==="Visszatámadás"&&
    (key==="Visszatámadás"||key==="Visszatámadás – "+catalog.get(weapon?.catalogId)?.name)?Math.max(max,v):max,0);
  const reactionSpeed=stat(weapon,"speed");
  const reactionAvailable=reactionLevel>0&&reactionSpeed>=1&&reactionSpeed<=5;
  function post(cmd){
    if(!send)return;
    const message=send(cmd);
    setError(message??"");
  }
  return <section className="general-frame fight-card" aria-labelledby="fight-time-title">
    <h2 id="fight-time-title">Harci szegmensek</h2>
    {!clock.id ? <p className="fight-note">A szegmensekhez indíts helyi harci jelenetet. Az Életerő és a felszerelés önállóan is használható.</p> :
      <Timeline character={character} others={others} state={state} clock={clock} />}
    {clock.id && <><div className="fight-row fight-clock">
      <label>Itt tartunk<input type="number" min={clock.at} step="1" value={at} placeholder={String(clock.at)} onChange={e=>setAt(e.target.value)} /></label>
      <button type="button" disabled={!scene||int(at)==null||int(at)<clock.at} onClick={()=>{scene("advance",int(at));setAt("");}}>Idővonal léptetése</button>
      <button type="button" disabled={!scene} onClick={()=>scene("advance",clock.at+1)}>+1 szegmens</button>
    </div>
    <details open><summary>Cselekvés hozzáadása</summary>
      <form className="fight-form" onSubmit={e=>{
        e.preventDefault();if(!label||delay==null||delay<0)return;
        post({op:change?"substitute":"queue",spec:{id:uid(),label,delay,parallel,formula,type:"action"}});setAmount("");setRoll("");
      }}>
        <div className="fight-row"><label>Időzítés<select aria-label="Időzítés" value={mode} onChange={e=>{setMode(e.target.value);setAmount("");}}><option value="manual">Kézi bevitel</option><option value="auto">Automatikus számítás</option></select></label>
        <label>Cselekvés<select aria-label="Cselekvés" value={kind} onChange={e=>{setKind(e.target.value);setAmount("");setQuick(false);}}>{Object.entries(actionList).filter(([id])=>id!=="skill:Fájdalomdüh"||hasRank(character,"Fájdalomdüh")).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label></div>
        {kind==="generic"&&<label>Megnevezés (opcionális)<input maxLength="120" value={name} onChange={e=>setName(e.target.value)} /></label>}
        {mode==="manual" ? kind!=="call"&&<label>Hány szegmens múlva?<input type="number" min="0" step="1" value={amount} onChange={e=>setAmount(e.target.value)} required /></label> :
          <>
            <p className="fight-note">Aktuális Gyorsaság: {personal==null?"—":Math.ceil(personal/2**haste)}{wound.combat!==0&&" · Sérülési harcérték: "+wound.combat}{haste>0&&" · Gyorsítás aktív"}</p>
            {speed.reason&&<p className="fight-note">{speed.reason}</p>}
            {uncertainArmor&&<p className="fight-note">Az egyedi vérthez nincs igazolt GyM: használd a kézi bevitelt.</p>}
            {kind==="strike"&&["shield","dual"].includes(loadout?.style)&&<label className="fight-check"><input type="checkbox" checked={alsoOff} onChange={e=>setAlsoOff(e.target.checked)} /> A mellékkézzel is támad</label>}
            {kind==="run"&&<label>Futástávolság (méter, 10 m-es egységek)<input type="number" min="10" step="10" value={distance} onChange={e=>setDistance(e.target.value)} /></label>}
            {(kind==="generic"||kind==="draw"||kind.startsWith("skill:")&&kind!=="skill:Fájdalomdüh")&&<label>{kind==="draw"?"Előhúzás ideje (1–10 szegmens)":"A KM által megállapított cselekvési idő"}<input type="number" min={kind==="draw"?1:0} max={kind==="draw"?10:undefined} value={amount} onChange={e=>setAmount(e.target.value)} /></label>}
            {kind!=="run"&&hasteAt(state,predictBase)>0&&<label className="fight-check"><input type="checkbox" checked={quick} onChange={e=>setQuick(e.target.checked)} /> A cselekvés fizikai ideje gyorsítható (KM)</label>}
            {kind!=="call"&&hasteAt(state,predictBase)<2&&<div className="fight-row"><label>Kezdeményezés (k6)<input type="number" min="1" max="6" value={roll} onChange={e=>setRoll(e.target.value)} /></label>
              <button type="button" onClick={()=>setRoll(String(1+Math.floor(Math.random()*6)))}>Opcionális k6-dobás</button></div>}
            {actionTime==null&&kind!=="call"&&<p className="fight-note">A cselekvéshez még nincs biztos idő vagy felszerelésadat. Használd a kézi bevitelt vagy add meg az időt.</p>}
          </>}
        {kind!=="call"&&<label className="fight-check"><input type="checkbox" checked={parallel} onChange={e=>{setParallel(e.target.checked);if(e.target.checked)setChange(false);}} /> A KM párhuzamosan engedte</label>}
        {capacity&&!parallel&&<label className="fight-check"><input type="checkbox" checked={change} onChange={e=>setChange(e.target.checked)} /> Új szándék: a hátralévő saját tervek törlése</label>}
        <div className="fight-row"><output aria-label="Szegmens előnézete">{delay!=null&&delay>=0?`${predictBase} + ${delay} → ${predictBase+delay}. szegmens`:"—"}</output>
          <button type={kind==="call"?"button":"submit"} onClick={kind==="call"?()=>post({op:"queue",spec:{id:uid(),label,delay:0,parallel:true}}):undefined} disabled={!send||!label||kind!=="call"&&(delay==null||delay<0)}>Rögzítés</button>
          <button type="button" disabled={!send||!state.undo} onClick={()=>post({op:"undo"})}>Visszavonás</button></div>
        {capacity&&<button type="button" disabled={!send} onClick={()=>post({op:"interrupt"})}>Saját függő művelet megszakítása</button>}
        {mode==="auto"&&kind!=="call"&&!change&&!parallel&&<details><summary>Több szegmensdobás előre</summary>
          <div className="fight-row"><label>Előredobások száma<input type="number" min="1" max="6" step="1" value={count} onChange={e=>setCount(e.target.value)} /></label>
          <button type="button" disabled={!send||automaticSpeed==null||!Number.isSafeInteger(actionTime)||!(int(count)>=1&&int(count)<=6)} onClick={rollAhead}>Előredobások ütemezése</button></div>
        </details>}
      </form>
    </details>
    {reactionAvailable && <details><summary>Visszatámadás · soron kívüli reakció</summary>
      <div className="fight-row"><label>Ellenfél megnevezése<input value={target} maxLength="120" onChange={e=>setTarget(e.target.value)} /></label>
      <button type="button" disabled={!send||!target.trim()} onClick={()=>post({op:"reaction",id:uid(),target:safeLabel(target),rank:reactionLevel,speed:reactionSpeed})}>Visszatámadás rögzítése</button></div>
      <p className="fight-note">Az eredeti terv megmarad, de {reactionSpeed} szegmenssel csúszik.</p>
    </details>}
    {state.effects.some(e=>!e.cancelled&&e.start>clock.at)&&<details><summary>Függő varázslás megszakítása · KM-döntés</summary>
      {state.effects.filter(e=>!e.cancelled&&e.start>clock.at).map(e=><button type="button" key={e.id} disabled={!send}
        onClick={()=>post({op:"cancelCast",id:e.id})}>{e.kind==="haste"?"Gyorsítás":"Sebgyógyítás"} · {e.start}. szegmens törlése</button>)}</details>}
    </>}
    {error && <p role="alert">{error}</p>}
    <details><summary>Helyi harci jelenet</summary><div className="fight-row">
      <button type="button" disabled={!scene} onClick={()=>{if(!clock.id||window.confirm("Új idővonal indul; az előző függő műveletek nem kerülnek át. Mehet?"))scene("new");}}>{clock.id?"Új helyi jelenet":"Helyi jelenet indítása"}</button>
      {clock.id&&<button type="button" disabled={!scene} onClick={()=>{if(window.confirm("Lezárod ezt a helyi harci jelenetet?"))scene("end");}}>Jelenet lezárása</button>}
      <label className="fight-check"><input type="checkbox" disabled={!send} checked={state.limitations} onChange={e=>post({op:"limitations",enabled:e.target.checked})} /> Képességromlás (választható szabály)</label>
    </div></details>
  </section>;
}

function Loadouts({character,clock,state,send}){
  const gear=gearRows(character);
  const [editing,setEditing]=useState(null);
  const [chosen,setChosen]=useState("");
  const [delay,setDelay]=useState("");
  const [error,setError]=useState("");
  const active=state.loadouts.find(x=>x.id===state.active);
  const label=k=>catalog.get(gear.find(x=>x.id===k)?.catalogId)?.name??"—";
  const skills=active ? weaponRanks(character,gear.find(e=>e.id===active.primary)?.catalogId) : null;
  const change=(n,v)=>setEditing({...editing,[n]:v});
  return <section className="general-frame fight-card" aria-label="Harci összeállítások">
    <h2><Swords size={19}/> Harci összeállítások</h2>
    <p>Aktív: <strong>{active?.name??"Nincs kiválasztva"}</strong>{active && <> · {active.style==="unarmed"?"Szabad kéz":label(active.primary)}{active.off&&" + "+label(active.off)}</>}</p>
    {active&&validateLoadout(character,active)&&<p role="status">{validateLoadout(character,active)}</p>}
    {skills&&<p className="fight-note">Főfegyver jártassága · Támadás {skills.attack} · Védekezés {skills.defense}</p>}
    <div className="fight-options">{state.loadouts.map(x=><button type="button" key={x.id} aria-pressed={chosen===x.id}
      onClick={()=>{setChosen(x.id);setDelay("");}}>{x.name}</button>)}</div>
    {chosen&&chosen!==state.active&&<div className="fight-row">
      {clock.id&&<label>Váltás ideje, szegmens (KM)<input type="number" min="0" value={delay} onChange={e=>setDelay(e.target.value)} /></label>}
      <button type="button" disabled={!send || clock.id&&!(int(delay)>=0&&int(delay)!=null)} onClick={()=>{
        const msg=send?.({op:"switch",id:uid(),chosen,delay:int(delay)});setError(msg??"");
      }}>{clock.id?"Váltás ütemezése":"Használat"}</button>
    </div>}
    <div className="fight-row"><button type="button" disabled={!send} onClick={()=>setEditing({id:uid(),name:"",style:"single",primary:"",off:""})}>+ Új összeállítás</button>
      {chosen&&<button type="button" disabled={!send||!!clock.id&&state.active===chosen} onClick={()=>setEditing(state.loadouts.find(x=>x.id===chosen))}>Kijelölt szerkesztése</button>}</div>
    {editing&&<form className="fight-form" onSubmit={e=>{
      e.preventDefault();const problem=validateLoadout(character,editing);if(problem){setError(problem);return;}
      const msg=send?.({op:"saveLoadout",data:editing});if(msg)setError(msg);else {setChosen(editing.id);setEditing(null);setError("");}
    }}>
      <label>Összeállítás neve<input value={editing.name} maxLength={70} onChange={e=>change("name",e.target.value)} required /></label>
      <label>Kézhasználat<select aria-label="Kézhasználat" value={editing.style} onChange={e=>setEditing({...editing,style:e.target.value,off:"",...(e.target.value==="unarmed"&&{primary:""})})}>
        {Object.entries(styles).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>
      {editing.style!=="unarmed"&&<label>Fő kéz<select aria-label="Fő kéz" value={editing.primary} onChange={e=>change("primary",e.target.value)}><option value="">Válassz fegyvert</option>
        {gear.filter(x=>catalog.get(x.catalogId).kind==="weapon").map(x=><option key={x.id} value={x.id}>{label(x.id)}</option>)}</select></label>}
      {["shield","dual"].includes(editing.style)&&<label>Másik kéz<select aria-label="Másik kéz" value={editing.off} onChange={e=>change("off",e.target.value)}><option value="">Válassz</option>
        {gear.filter(x=>catalog.get(x.catalogId).kind===(editing.style==="shield"?"shield":"weapon")).map(x=><option key={x.id} value={x.id}>{label(x.id)}</option>)}</select></label>}
      <div className="fight-row"><button type="submit" disabled={!send}>Összeállítás mentése</button>
      <button type="button" onClick={()=>setEditing(null)}>Mégse</button></div>
    </form>}
    {error&&<p role="alert">{error}</p>}
  </section>;
}

const coordinates={head:[50,12],neck:[52,22],chest:[50,33],back:[57,40],rightShoulder:[39,28],leftShoulder:[62,28],rightUpper:[35,40],leftUpper:[66,40],rightForearm:[31,53],leftForearm:[70,53],rightHand:[28,67],leftHand:[73,67],rightLeg:[43,82],leftLeg:[57,82]};
const left=["head","rightShoulder","rightUpper","rightForearm","rightHand","rightLeg","back"];
const right=["neck","leftShoulder","chest","leftUpper","leftForearm","leftHand","leftLeg"];
function ArmorDiagram({layers}){
  const [focus,setFocus]=useState("chest");
  const labels=[left,right].flatMap((side,d)=>side.map((zone,i)=>({zone,d,y:10+i*13})));
  return <>
    <div className="fight-armor-diagram">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="fight-metal"><stop stopColor="#303845"/><stop offset=".52" stopColor="#a49a77"/><stop offset="1" stopColor="#29323e"/></linearGradient></defs>
        <g fill="url(#fight-metal)" stroke="#d7a85b" strokeWidth=".55" strokeLinejoin="round">
          <path d="M45 10 Q50 3 55 10 L56 18 53 22 47 22 44 18Z M47 22H53L56 27H44Z"/>
          <path d="M43 26 57 26 62 32 57 47 56 53H44L43 47 38 32Z M38 27 43 26 42 36 36 38 33 33Z M62 27 57 26 58 36 64 38 67 33Z"/>
          <path d="M36 37 41 36 36 51 31 51Z M64 37 59 36 64 51 69 51Z M31 51 36 51 32 65 27 65Z M69 51 64 51 68 65 73 65Z"/>
          <path d="M27 65 32 65 31 71 26 72 24 68Z M73 65 68 65 69 71 74 72 76 68Z"/>
          <path d="M44 51H56L59 62 53 63 50 58 47 63 41 62Z M42 62 48 62 47 78 46 92 43 95 36 95 36 92 40 77Z M58 62 52 62 53 78 54 92 57 95 64 95 64 92 60 77Z"/>
          <path d="M45 15H55M46 17H54M43 35 50 43 57 35M42 49H58" fill="none" stroke="#1b2634" strokeWidth="1.2"/>
        </g>
        {labels.map(({zone,d,y})=>{const [x,v]=coordinates[zone];return <g className={zone===focus?"focus":""} key={zone}><path d={`M${d?75:25} ${y} L${d?72:28} ${y} L${x} ${v}`}/><circle cx={x} cy={v} r=".9"/></g>;})}
      </svg>
      {labels.map(({zone,d,y})=><button key={zone} type="button" className={d?"right":"left"} style={{top:y+"%"}} aria-pressed={zone===focus} onClick={()=>setFocus(zone)}>
        {zones[zone]} <b>{layers[zone].map(l=>l.level??"?").join(" / ")||"—"}</b></button>)}
    </div>
    <p className="fight-note"><strong>{zones[focus]}:</strong> {layers[focus].length?layers[focus].map(x=>`${x.label} (${x.level??"nincs rögzített szint"})`).join(" · "):"Nincs rögzített védelem."}</p>
  </>;
}
function Armor({character,state,send}){
  const gear=gearRows(character).filter(e=>catalog.get(e.catalogId).kind==="armor");
  const [configure,setConfigure]=useState("");
  const [custom,setCustom]=useState(null);
  const entry=gear.find(x=>x.id===configure);
  const coverage=entry?(state.armorZones[configure]??defaultArmor[entry.catalogId]??[]):[];
  return <section className="general-frame fight-card" aria-label="Viselt páncélzat">
    <h2><Shield size={19}/> Viselt páncélzat</h2>
    <div className="fight-row">
      <label>Páncél választása<select aria-label="Páncél választása" value={configure} onChange={e=>setConfigure(e.target.value)}><option value="">Válassz felszerelést</option>
        {gear.map(x=><option key={x.id} value={x.id}>{catalog.get(x.catalogId).name}{x.equipped?" · viselt":""}</option>)}</select></label>
      <button type="button" disabled={!send} onClick={()=>setCustom({id:uid(),name:"",levels:{},worn:true})}>+ Egyedi páncél</button>
    </div>
    {entry&&<details open><summary>{catalog.get(entry.catalogId).name} · beállítások</summary>
      <label className="fight-check"><input type="checkbox" disabled={!send} checked={entry.equipped===true} onChange={e=>send({op:"wear",id:entry.id,worn:e.target.checked})} /> Viseli a karakter</label>
      <p className="fight-note">Védett zónák a konkrét darab szerint. Egymásra vett rétegek szintjei külön jelennek meg.</p>
      <div className="fight-zones-form">{Object.entries(zones).map(([id,desc])=><label key={id} className="fight-check"><input type="checkbox" disabled={!send} checked={coverage.includes(id)}
        onChange={e=>send({op:"zones",id:entry.id,zones:e.target.checked?[...coverage,id]:coverage.filter(x=>x!==id)})}/>{desc}</label>)}</div>
    </details>}
    {state.customArmor.map(x=><div key={x.id} className="fight-row">
      <label className="fight-check"><input type="checkbox" disabled={!send} checked={x.worn} onChange={e=>send({op:"customArmor",item:{...x,worn:e.target.checked}})} /> {x.name}</label>
      <button type="button" disabled={!send} onClick={()=>setCustom(x)}>Szerkesztés: {x.name}</button>
    </div>)}
    {custom&&<form className="fight-form" onSubmit={e=>{e.preventDefault();if(custom.name.trim()){send?.({op:"customArmor",item:custom});setCustom(null);}}}>
      <label>Egyedi páncél neve<input value={custom.name} maxLength={70} onChange={e=>setCustom({...custom,name:e.target.value})} required /></label>
      <div className="fight-zones-form">{Object.entries(zones).map(([id,label])=><label key={id}>{label}<input type="number" min="0" max="10" value={custom.levels[id]??""}
        onChange={e=>setCustom({...custom,levels:{...custom.levels,[id]:e.target.value}})} /></label>)}</div>
      <p className="fight-note">Az egyedi zónavédelmen kívüli súlyt és mozgási hatást ne becsüld automatikusan: ha számít, a KM adja meg a kézi időzítésben.</p>
      <div className="fight-row"><button type="submit" disabled={!send}>Egyedi páncél mentése</button><button type="button" onClick={()=>setCustom(null)}>Mégse</button></div>
    </form>}
    <ArmorDiagram layers={armorZones(character,state)}/>
  </section>;
}
export default function Harc({character,clock,others=[],send,scene}){
  const state=readFight(character,clock);
  return <div className="fight-workspace">
    <Health character={character} send={send}/>
    <Segments character={character} others={others} clock={clock} state={state} send={send} scene={scene}/>
    <Loadouts character={character} clock={clock} state={state} send={send}/>
    <Armor character={character} state={state} send={send}/>
  </div>;
}
