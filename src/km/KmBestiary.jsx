import {useState} from "react";
import {PawPrint,Star} from "lucide-react";
import themedBestiary from "../assets/theme/bestiary.webp";
import {bestiaryEntries,validImage} from "./desk.js";
import {thumbnail} from "./imageFile.js";

const fields={description:"Leírás",appearance:"Külső",habitat:"Élőhely",behavior:"Viselkedés",attributes:"Főértékek",
  skills:"Jártasságok",combat:"Harci értékek",magic:"Mágia",powers:"Képességek",equipment:"Felszerelés",loot:"Zsákmány",reference:"Forrás / jegyzet"};
export function BestiaryEditor({entry,save,cancel}){
  const [image,setImage]=useState(validImage(entry.image)?entry.image:"");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  return <form className="km-gridform" onSubmit={e=>{
    e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));
    const next={id:entry.id,...Object.fromEntries(Object.entries(f).map(([k,v])=>[k,String(v).trim()])),image};
    if(next.name&&next.type)save(next);
  }}>
    <label>Név<input name="name" required maxLength={120} defaultValue={entry.name??""}/></label>
    <label>Faj vagy típus<input name="type" required maxLength={120} defaultValue={entry.type??""}/></label>
    <label>Erősség (1–10)<input name="rating" type="number" min="1" max="10" defaultValue={entry.rating??""}/></label>
    <label>Élőhely<input name="habitat" maxLength={120} defaultValue={entry.habitat??""}/></label>
    <label className="km-span">Saját illusztráció<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{
      const file=e.target.files?.[0];e.target.value="";if(!file)return;
      setBusy(true);try{setImage(await thumbnail(file));setError("");}catch(err){setError(err.message);}finally{setBusy(false);}
    }}/></label>
    {image&&<div className="km-row km-span"><img className="km-creature-media" src={image} alt="Az új illusztráció előnézete"/><button type="button" onClick={()=>setImage("")}>Kép eltávolítása</button></div>}
    <label className="km-span">Leírás<textarea name="description" rows={3} maxLength={4000} defaultValue={entry.description??""}/></label>
    <details className="km-span"><summary>További lényadatok és játékértékek</summary><div className="km-gridform">
      {Object.entries(fields).filter(([id])=>!["description","habitat"].includes(id)).map(([id,title])=><label key={id}>{title}
        <textarea name={id} rows={2} maxLength={4000} defaultValue={entry[id]??""}/></label>)}
    </div></details>
    {error&&<p role="alert">{error}</p>}
    <div className="km-row km-span"><button type="submit" disabled={busy}>Saját lény mentése</button><button type="button" onClick={cancel}>Mégse</button></div>
  </form>;
}
export default function KmBestiary({entries,change,desk,changeDesk,addActor,viewMemory,saveView}){
  const [filter,setFilter]=useState(()=>viewMemory?.kmBestiaryFilter??{});
  const [editing,setEditing]=useState(null);
  const filters=(key,value)=>{
    const next={...filter,[key]:value};setFilter(next);
    if(viewMemory){viewMemory.kmBestiaryFilter=next;saveView?.();}
  };
  const rows=bestiaryEntries(entries,{...filter,favorites:desk.favorites});
  const types=[...new Set(entries.map(x=>x.type).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"hu"));
  const places=[...new Set(entries.map(x=>x.habitat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"hu"));
  return <section className="km-bestiary">
    <h2>Bestiárium</h2>
    <p>Az Alapkönyv 15 lényadatlapja oldalszámmal. A könyvi képet és a teljes leírást a hivatkozásnál találod; saját lényhez külön illusztráció és szerkeszthető játékértékek adhatók.</p>
    <div className="km-gridform km-filter">
      <label>Keresés név, faj vagy élőhely szerint<input type="search" value={filter.query??""} onChange={e=>filters("query",e.target.value)}/></label>
      <label>Forrás<select aria-label="Forrás szűrése" value={filter.origin??""} onChange={e=>filters("origin",e.target.value)}><option value="">Minden forrás</option><option value="book">Alapkönyv</option><option value="own">Saját lények</option></select></label>
      <label>Élőhely<select aria-label="Élőhely szűrése" value={filter.habitat??""} onChange={e=>filters("habitat",e.target.value)}><option value="">Minden élőhely</option>{places.map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Faj / típus<select aria-label="Faj / típus szűrése" value={filter.type??""} onChange={e=>filters("type",e.target.value)}><option value="">Minden típus</option><option>Könyvi lény</option>{types.filter(x=>x!=="Könyvi lény").map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Erősség<select aria-label="Erősség szűrése" value={filter.rating??""} onChange={e=>filters("rating",e.target.value)}><option value="">Mind</option>{Array.from({length:10},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
      <label className="km-check"><input type="checkbox" checked={filter.favorite===true} onChange={e=>filters("favorite",e.target.checked)}/> Csak kedvencek</label>
    </div>
    <button type="button" onClick={()=>setEditing({id:crypto.randomUUID()})}>Saját lény hozzáadása</button>
    {editing&&<BestiaryEditor key={editing.id} entry={editing} cancel={()=>setEditing(null)} save={e=>{
      change(entries.some(x=>x.id===e.id)?entries.map(x=>x.id===e.id?e:x):[...entries,e]);setEditing(null);
    }}/>}
    <p role="status">{rows.length} találat</p>
    <ul className="km-bestiary-list">{rows.map(e=><li key={e.id}>
      <details>
        <summary><PawPrint size={17} aria-hidden="true"/><strong>{e.name}</strong><small>{e.origin==="book"?"Alapkönyv · "+e.page+". o.":"Saját · "+e.type}</small></summary>
        <div className="km-bestiary-detail">
          {validImage(e.image)?<img className="km-creature-media" alt={e.name+" illusztrációja"} src={e.image}/>:
            <img className="km-creature-media" alt="Díszkép, nem a lény hivatalos ábrája" src={themedBestiary}/>}
          {e.origin==="book"?<div><a href={e.source} target="_blank" rel="noopener noreferrer">Könyvi adatlap megnyitása</a>
            <p>A saját kalandhoz készíthetsz szerkeszthető példányt; a könyvi bejegyzést ez nem módosítja.</p></div>:
            <dl>{Object.entries(fields).filter(([key])=>e[key]).map(([key,title])=><div key={key}><dt>{title}</dt><dd>{e[key]}</dd></div>)}</dl>}
        </div>
        <div className="km-row">
          <button type="button" aria-pressed={desk.favorites.includes(e.id)} onClick={()=>changeDesk({...desk,favorites:desk.favorites.includes(e.id)?
            desk.favorites.filter(id=>id!==e.id):[...desk.favorites,e.id]})}><Star size={15}/> Kedvenc</button>
          {e.origin==="own"&&<button type="button" onClick={()=>setEditing(e)}>Szerkesztés</button>}
          <button type="button" onClick={()=>setEditing(e.origin==="book"?{id:crypto.randomUUID(),name:e.name,type:"Saját lény",reference:e.source}:
            {...e,id:crypto.randomUUID(),name:e.name+" (másolat)"})}>Saját példány</button>
          {addActor&&<button type="button" onClick={()=>addActor(e)}>Jelenethez adás</button>}
        </div>
      </details>
    </li>)}</ul>
  </section>;
}
