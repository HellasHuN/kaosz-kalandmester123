import { useState } from "react";
import { changeScene, putEvent, putEncounter, encounterSegments, timeline } from "./desk.js";
import SegmentTimeline from "../teszt/SegmentTimeline.jsx";

const statusNames={planned:"Előkészítés",running:"Játékban",paused:"Szünetel",closed:"Lezárt"};
const clean=form=>Object.fromEntries(new FormData(form));
const sampleScene="Egy kihűlt fogadó ablakában lámpa ég. A csapat nyomokat kereshet, vagy bekopoghat.";

export function SceneOverview({desk,characters,adventure,change,links,open,unread}){
  const [editing,setEditing]=useState(false);
  const [error,setError]=useState("");
  const stats=[
    ["characters","Játékoskarakterek",characters.length],["actors","Aktív NPC-k",desk.encounters.filter(e=>e.active&&e.kind==="npc").length],
    ["actors","Aktív ellenfelek",desk.encounters.filter(e=>e.active&&e.kind==="enemy").length],
    ["events","Függő események",desk.events.filter(e=>e.status==="planned").length],
    ["messages","Olvasatlan üzenetek",unread],
  ];
  return <section className="km-overview">
    <article className="km-scene">
      <header><span className="km-kicker">Kaland áttekintése</span><strong className="km-status">{statusNames[desk.status]}</strong></header>
      <h2>{desk.title}</h2>
      <dl className="km-scene-facts">
        <div><dt>Helyszín</dt><dd>{desk.place||"Nincs megadva"}</dd></div>
        <div><dt>Kalandnap</dt><dd>{desk.day}. nap</dd></div>
        <div><dt>Napszak</dt><dd>{desk.time||"Nincs megadva"}</dd></div>
        <div><dt>Időjárás</dt><dd>{desk.weather||"Nincs megadva"}</dd></div>
      </dl>
      <p>{desk.summary||(!adventure.desk&&sampleScene)||"Ehhez a jelenethez még nincs leírás."}</p>
      <div className="km-row">
        <button type="button" onClick={()=>{setEditing(!editing);setError("");}}>{editing?"Szerkesztés bezárása":"Jelenet szerkesztése"}</button>
        {desk.status!=="running"&&<button type="button" onClick={()=>change({...desk,status:"running"})}>{desk.status==="paused"?"Jelenet folytatása":"Jelenet indítása"}</button>}
        {desk.status==="running"&&<button type="button" onClick={()=>change({...desk,status:"paused"})}>Jelenet szüneteltetése</button>}
        {(desk.status==="running"||desk.status==="paused")&&<button type="button" onClick={()=>{if(window.confirm("Lezárod ezt a jelenetet? A feljegyzések megmaradnak."))change({...desk,status:"closed"});}}>Jelenet lezárása</button>}
      </div>
      {editing&&<form className="km-gridform" onSubmit={e=>{
        e.preventDefault();const next=changeScene(desk,{...clean(e.currentTarget),status:desk.status});
        if(next===desk){setError("A jelenet címe és egy érvényes nap szükséges.");return;}
        change(next);setEditing(false);
      }}>
        <label>Kaland címe<input name="title" defaultValue={desk.title} required maxLength={120}/></label>
        <label>Helyszín<input name="place" defaultValue={desk.place} maxLength={120}/></label>
        <label>Kalandnap<input type="number" name="day" min="1" max="9999" defaultValue={desk.day} required/></label>
        <label>Napszak<input name="time" defaultValue={desk.time} maxLength={70}/></label>
        <label>Időjárás<input name="weather" defaultValue={desk.weather} maxLength={70}/></label>
        <label className="km-span">Jelenet leírása<textarea name="summary" defaultValue={desk.summary} rows={3} maxLength={2000}/></label>
        {error&&<p role="alert">{error}</p>}
        <div className="km-row"><button type="submit">Jelenet mentése</button><button type="button" onClick={()=>setEditing(false)}>Mégse</button></div>
      </form>}
    </article>
    <div className="km-metrics" aria-label="Kaland állapota">
      {stats.map(([id,label,value])=><button type="button" onClick={()=>open(id)} key={label}><strong>{value}</strong><span>{label}</span></button>)}
    </div>
    <h3>Mesélői eszközök</h3>
    <div className="km-launchers">{links.filter(item=>item.home).map(({id,label,icon:Icon,detail})=>
      <button type="button" onClick={()=>open(id)} key={id}><Icon aria-hidden="true"/><strong>{label}</strong><small>{detail}</small></button>)}</div>
  </section>;
}
export function CharacterList({characters,openCharacter,message,trial}){
  return <section><h2>Játékosok és karakterek</h2>
    <p>A tesztben ebben a böngészőben betöltött karaktereket látod, nem online jelenlétet.</p>
    {characters.length===0&&<p>Nincs betöltött karakter.</p>}
    <ul className="km-records">{characters.map(c=><li key={c.id}>
      <div><strong>{c.name}</strong><small>{[c.race,c.subrace,c.id==="teszt-utazo"?"Mintakarakter":null].filter(Boolean).join(" · ")}</small></div>
      <div className="km-row">
        {openCharacter&&<button type="button" onClick={()=>openCharacter(c)}>Karakterlap megnyitása</button>}
        <button type="button" onClick={()=>message(c.id)}>Üzenet neki</button>
        <button type="button" onClick={()=>trial(c.id)}>Titkos próba</button>
      </div>
    </li>)}</ul>
  </section>;
}
export function Events({desk,change,current}){
  const [editor,setEditor]=useState(null);
  const [error,setError]=useState("");
  const events=[...desk.events].sort((a,b)=>(a.status==="done")-(b.status==="done")||(a.segment??Infinity)-(b.segment??Infinity));
  return <section>
    <h2>Kalandesemények</h2>
    <p>KM-jegyzetként kezeljük őket. Az idővonal jelezheti, hogy eljött az idejük, de a program nem játssza le helyetted.</p>
    <button type="button" onClick={()=>{setError("");setEditor({id:crypto.randomUUID(),title:"",status:"planned"});}}>+ Új esemény</button>
    {editor&&<form key={editor.id} className="km-gridform" onSubmit={e=>{
      e.preventDefault();const next=putEvent(desk,{...clean(e.currentTarget),id:editor.id,status:editor.status});
      if(next===desk){setError("Adj meg eseménynevet és érvényes szegmenst.");return;}
      change(next);setEditor(null);
    }}>
      <label>Esemény címe<input name="title" defaultValue={editor.title} required maxLength={120}/></label>
      <label>Tervezett szegmens (opcionális)<input name="segment" type="number" min="1" max="999999" defaultValue={editor.segment??""}/></label>
      <label className="km-span">Esemény jegyzete<textarea name="notes" rows={3} maxLength={1600} defaultValue={editor.notes??""}/></label>
      {error&&<p role="alert">{error}</p>}
      <div className="km-row"><button type="submit">Esemény mentése</button><button type="button" onClick={()=>setEditor(null)}>Mégse</button></div>
    </form>}
    {events.length===0&&<p>Még nincs esemény.</p>}
    <ul className="km-records">{events.map(row=><li key={row.id}><div>
      <strong>{row.title}</strong><small>{row.segment?row.segment+". szegmens · ":""}{row.status==="done"?"Lezárva":row.segment!=null&&row.segment<=current?"Esedékes":"Tervezett"}</small>
      {row.notes&&<p>{row.notes}</p>}</div>
      <div className="km-row"><button type="button" onClick={()=>{setError("");setEditor(row);}}>Szerkesztés</button>
        <button type="button" onClick={()=>change(putEvent(desk,{...row,status:row.status==="planned"?"done":"planned"}))}>{row.status==="planned"?"Esemény lezárása":"Visszanyitás"}</button>
        <button type="button" onClick={()=>{if(window.confirm("Törlöd ezt az eseményt?"))change({...desk,events:desk.events.filter(e=>e.id!==row.id)});}}>Törlés</button>
      </div>
    </li>)}</ul>
  </section>;
}
export function Encounters({desk,entries,change}){
  const [editor,setEditor]=useState(null);
  const [error,setError]=useState("");
  const [filter,setFilter]=useState("");
  return <section><h2>NPC-k és ellenfelek</h2>
    <p>Helyi jelenetszereplők. A megosztás alapból ki van kapcsolva; a játékosnézet csak a ténylegesen engedélyezett jelölőt mutatja.</p>
    <div className="km-row"><button type="button" onClick={()=>{setError("");setEditor({id:crypto.randomUUID(),kind:"npc",active:true});}}>+ Jelenetszereplő</button>
      <label>Típus szűrése<select aria-label="Típus szűrése" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Mindkettő</option><option value="npc">NPC-k</option><option value="enemy">Ellenfelek</option></select></label>
    </div>
    {editor&&<form key={editor.id} className="km-gridform" onSubmit={e=>{
      e.preventDefault();const next=putEncounter(desk,{...clean(e.currentTarget),id:editor.id,visible:e.currentTarget.elements.visible.checked,active:e.currentTarget.elements.active.checked});
      if(next===desk){setError("A név, szegmens és ÉP nem érvényes. Az aktuális ÉP nem lehet több a maximumnál.");return;}
      change(next);setEditor(null);
    }}>
      <label>Szereplő neve<input name="name" value={editor.name??""} onChange={e=>setEditor({...editor,name:e.target.value})} required maxLength={120}/></label>
      <label>Szereplő típusa<select aria-label="Szereplő típusa" name="kind" defaultValue={editor.kind}><option value="npc">NPC</option><option value="enemy">Ellenfél</option></select></label>
      <label>Bestiáriumból (opcionális)<select aria-label="Bestiáriumból" name="sourceId" value={editor.sourceId??""} onChange={e=>{
        const found=entries.find(x=>x.id===e.target.value);
        setEditor({...editor,name:editor.name||found?.name||"",sourceId:e.target.value});
      }}><option value="">Szabadon megadott</option>{entries.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
      <label>Következő szegmens<input name="segment" type="number" min="1" max="999999" defaultValue={editor.segment??""}/></label>
      <label>Aktuális ÉP<input name="hp" type="number" min="0" max="9999" defaultValue={editor.hp??""}/></label>
      <label>Maximális ÉP<input name="maxHp" type="number" min="1" max="9999" defaultValue={editor.maxHp??""}/></label>
      <label className="km-span">KM megjegyzés<textarea name="notes" rows={3} defaultValue={editor.notes??""} maxLength={1600}/></label>
      <label className="km-check"><input name="active" type="checkbox" defaultChecked={editor.active!==false}/> Aktív a jelenetben</label>
      <label className="km-check"><input name="visible" type="checkbox" defaultChecked={editor.visible}/> A jelölő megosztható</label>
      {error&&<p role="alert">{error}</p>}
      <div className="km-row"><button type="submit">Szereplő mentése</button><button type="button" onClick={()=>setEditor(null)}>Mégse</button></div>
    </form>}
    <ul className="km-records">{desk.encounters.filter(e=>!filter||e.kind===filter).map(e=><li key={e.id}><div>
      <strong>{e.name}</strong><small>{[e.kind==="npc"?"NPC":"Ellenfél",e.active?"Aktív":"Nem aktív",e.visible?"Megosztható":"Rejtett",e.segment?e.segment+". szegmens":null,e.hp!=null?(e.hp+" / "+(e.maxHp??"—")+" ÉP"):null].filter(Boolean).join(" · ")}</small>
      {e.notes&&<p>{e.notes}</p>}</div><div className="km-row"><button type="button" onClick={()=>{setError("");setEditor(e);}}>Szerkesztés</button>
      <button type="button" onClick={()=>{if(window.confirm("Eltávolítod a szereplőt a jelenetből?"))change({...desk,encounters:desk.encounters.filter(x=>x.id!==e.id)});}}>Eltávolítás</button></div></li>)}</ul>
  </section>;
}
export function DeskTimeline({desk,change,adventure,characters,onChange}) {
  const extras=encounterSegments(desk);
  const projection=characters.flatMap(c=>(c.fight?.scene&&c.fight.scene===adventure.combatClock?.id?
    c.fight.events?.filter(e=>e.status==="pending")??[]:[]).map(e=>({id:c.id+":"+e.id,name:c.name,segment:e.end,kind:"plan"})));
  const t=timeline(adventure.segments??[],adventure.combatClock?.id ? adventure.combatClock.at : adventure.currentSegment,[...extras,...projection]);
  return <section aria-label="KM harci idővonal">
    <h2>Harci idővonal</h2>
    <p>Itt tartunk: <strong>{t.at}. szegmens</strong>{t.upcoming[0]&&<> · Következő: <strong>{t.upcoming[0].name} ({t.upcoming[0].segment}.)</strong></>}</p>
    <div className="km-axis" tabIndex={0} role="region" aria-label="Vízszintes idővonal">
      {t.ticks.map(n=><div key={n} className="km-tick" data-now={t.at===n}>
        <div>{t.rows.filter(e=>e.segment===n).map(e=><span className="km-pin" title={e.name} key={e.id} data-kind={e.kind}>{[...e.name][0]}</span>)}</div><b>{n}</b>
      </div>)}
    </div>
    <div className="km-row">
      <label className="km-check"><input type="checkbox" checked={desk.showNpc} onChange={e=>change({...desk,showNpc:e.target.checked})}/> NPC-k mutatása a játékosoknak</label>
      <label className="km-check"><input type="checkbox" checked={desk.showEnemies} onChange={e=>change({...desk,showEnemies:e.target.checked})}/> Ellenfelek mutatása a játékosoknak</label>
    </div>
    {extras.length>0&&<ul className="km-records">{extras.sort((a,b)=>a.segment-b.segment).map(e=><li key={e.id}>
      <strong>{e.name}</strong><small>{e.segment}. szegmens · {e.visible?"Játékosnak látható":"Csak KM-nézet"}</small></li>)}</ul>}
    <details className="km-disclosure"><summary>Kézi és számított szegmensrészletek</summary>
      <SegmentTimeline km characters={characters} entries={adventure.segments??[]} current={adventure.currentSegment}
        onChange={(segments,currentSegment)=>onChange({...adventure,segments,currentSegment})}/>
    </details>
  </section>;
}
