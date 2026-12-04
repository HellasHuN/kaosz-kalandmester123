import {useState} from "react";
import { MapPin, Minus, Plus } from "lucide-react";
import demoAtlas from "../assets/theme/atlas.webp";
import {putRoute,validImage} from "./desk.js";
import {thumbnail} from "./imageFile.js";

const kinds={town:"Település",region:"Táj / régió",secret:"KM-jelölő"};
const sample=[
  {id:"demo-fogado",name:"Ködbe veszett fogadó",x:36,y:54,kind:"town"},
  {id:"demo-hid",name:"Kőhíd",x:65,y:38,kind:"town"},
  {id:"demo-erdo",name:"Ködös erdő",x:22,y:27,kind:"region"},
  {id:"demo-domb",name:"Szeles dombvidék",x:71,y:75,kind:"region"},
];
const opts=[["image","Térképkép"],["town","Települések"],["region","Táj / régiók"],["secret","Saját KM-jelölők"],["trade","Kereskedelmi útvonalak"],["path","Egyéb utak"]];
const pct=v=>typeof v==="string"&&v.trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=100;
export default function KmAtlas({desk,change,markers=[],onMarkers}){
  const [zoom,setZoom]=useState(1);
  const [layer,setLayer]=useState(()=>Object.fromEntries(opts.map(([key])=>[key,true])));
  const [query,setQuery]=useState("");
  const [chosen,setChosen]=useState(null);
  const [pinning,setPinning]=useState(false);
  const [point,setPoint]=useState({});
  const [editing,setEditing]=useState(null);
  const [error,setError]=useState("");
  const custom=validImage(desk.mapImage,820000);
  const own=markers.filter(m=>m.mapId=== (custom?"own":"demo")||(!custom&&m.mapId==null)).map(m=>({...m,kind:m.kind??"secret"}));
  const places=[...(custom?[]:sample),...own];
  const visible=places.filter(p=>layer[p.kind]&&p.name.toLocaleLowerCase("hu").includes(query.trim().toLocaleLowerCase("hu")));
  const selected=places.find(x=>x.id===chosen);
  const route=desk.routes.map(x=>({...x,a:places.find(p=>p.id===x.from),b:places.find(p=>p.id===x.to)})).filter(x=>x.a&&x.b);
  return <section className="km-atlas">
    <h2>Világtérkép</h2>
    <p>{custom?(desk.mapCaption||"Saját betöltött térképkép. A jelölőket és az utakat a KM adja meg."):"Szemléltető térkép, nem hivatalos Worluk-atlasz. Betölthetsz saját térképet, majd a térképre kattintva vagy koordinátákkal elhelyezheted a jelölőket."}</p>
    <div className="km-row">
      <label>Saját térképkép<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{
        const file=e.target.files?.[0];e.target.value="";if(!file)return;
        try{
          const mapImage=await thumbnail(file,{edge:1400,max:820000});
          if(custom&&!window.confirm("Lecseréled a saját térképképet? A hozzá rögzített pontok megmaradnak azonos százalékos helyen."))return;
          change({...desk,mapImage});setChosen(null);setError("");setZoom(1);
        } catch(err){setError(err.message);}
      }}/></label>
      {custom&&<button type="button" onClick={()=>{if(window.confirm("Visszatérsz a bemutatótérképhez? A saját pontokat nem töröljük.")){change({...desk,mapImage:""});setChosen(null);}}}>Bemutatókép visszaállítása</button>}
    </div>
    {custom&&<label>Térkép neve vagy forrása<input value={desk.mapCaption} maxLength={240} onChange={e=>change({...desk,mapCaption:e.target.value})}/></label>}
    <div className="km-row km-map-tools">
      <button type="button" onClick={()=>setZoom(Math.max(1,zoom-.25))} disabled={zoom===1}><Minus size={16}/> Kicsinyítés</button>
      <output aria-label="Nagyítás mértéke">{Math.round(zoom*100)}%</output>
      <button type="button" onClick={()=>setZoom(Math.min(4,zoom+.25))} disabled={zoom===4}><Plus size={16}/> Nagyítás</button>
      <button type="button" aria-pressed={pinning} onClick={()=>{setPinning(!pinning);setEditing(null);}}>Pont kijelölése a képen</button>
    </div>
    <details className="km-disclosure"><summary>Térképrétegek és keresés</summary>
      <label>Helyszín keresése<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <div className="km-row">{opts.map(([key,label])=><label key={key} className="km-check"><input type="checkbox" checked={layer[key]} onChange={e=>setLayer({...layer,[key]:e.target.checked})}/>{label}</label>)}</div>
    </details>
    <div className="km-map-viewport" tabIndex={0} role="region" aria-label="Nagyítható és görgethető világtérkép">
      <div className="km-map-space" style={{width:zoom*100+"%",height:zoom*335+"px"}}>
        {layer.image&&<img src={custom?desk.mapImage:demoAtlas} alt={custom?"Saját térkép":"Szemléltető fantasy táj"}/>}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {route.filter(r=>layer[r.kind]).map(r=><line key={r.id} x1={r.a.x} y1={r.a.y} x2={r.b.x} y2={r.b.y} data-kind={r.kind}/>)}
        </svg>
        {pinning&&<button className="km-pick-surface" type="button" aria-label="Térképpont elhelyezése" onClick={e=>{
          const rect=e.currentTarget.getBoundingClientRect();
          setPoint(e.detail?{x:(100*(e.clientX-rect.left)/rect.width).toFixed(1),y:(100*(e.clientY-rect.top)/rect.height).toFixed(1)}:{x:"50",y:"50"});
          setEditing({});setPinning(false);
        }}/>}
        {visible.map(p=><button type="button" key={p.id} className="km-map-marker" data-layer={p.kind} title={p.name} aria-pressed={p.id===chosen}
          style={{left:p.x+"%",top:p.y+"%"}} onClick={()=>setChosen(p.id)}><MapPin size={16} aria-hidden="true"/><span>{p.name}</span></button>)}
      </div>
    </div>
    {selected&&<p role="status"><strong>{selected.name}</strong> · {kinds[selected.kind]}{selected.note&&" · "+selected.note}</p>}
    {error&&<p role="alert">{error}</p>}
    <div className="km-row"><button type="button" onClick={()=>{setPoint({});setEditing({});}}>+ Jelölő kézzel</button></div>
    {editing&&<form key={editing.id??"new"} className="km-gridform" onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget),name=String(f.get("name")).trim();
      if(!name||!pct(f.get("x"))||!pct(f.get("y"))){setError("Adj nevet és 0–100 közötti koordinátát.");return;}
      const next={id:editing.id??crypto.randomUUID(),name,x:Number(f.get("x")),y:Number(f.get("y")),layer:"Saját jelölők",
        kind:Object.hasOwn(kinds,f.get("kind"))?f.get("kind"):"secret",mapId:custom?"own":"demo",note:String(f.get("note")??"").trim()};
      onMarkers(markers.some(m=>m.id===next.id)?markers.map(m=>m.id===next.id?next:m):[...markers,next]);setEditing(null);setError("");setChosen(next.id);
    }}>
      <label>Jelölő neve<input name="name" defaultValue={editing.name??""} required maxLength={80}/></label>
      <label>Jelölő rétege<select name="kind" defaultValue={editing.kind??"secret"} aria-label="Jelölő rétege">{Object.entries(kinds).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
      <label>Vízszintes hely (%)<input type="number" step=".1" min="0" max="100" name="x" defaultValue={editing.x??point.x??""} required/></label>
      <label>Függőleges hely (%)<input type="number" step=".1" min="0" max="100" name="y" defaultValue={editing.y??point.y??""} required/></label>
      <label className="km-span">Jelölő megjegyzése<input name="note" maxLength={300} defaultValue={editing.note??""}/></label>
      <div className="km-row"><button type="submit">Jelölő mentése</button><button type="button" onClick={()=>setEditing(null)}>Mégse</button></div>
    </form>}
    <details className="km-disclosure"><summary>Térképpontok listája</summary>
      <ul className="km-records">{visible.map(p=><li key={p.id}><button type="button" onClick={()=>setChosen(p.id)}>{p.name}</button>{own.some(x=>x.id===p.id)&&<div className="km-row">
        <button type="button" onClick={()=>setEditing(p)}>Jelölő szerkesztése</button>
        <button type="button" onClick={()=>{if(window.confirm("Jelölő törlése?"))onMarkers(markers.filter(x=>x.id!==p.id),p.id);}}>Jelölő törlése</button></div>}</li>)}</ul>
    </details>
    <details className="km-disclosure"><summary>Útvonalak kezelése</summary>
      <p>Az útvonal két rögzített pontot kapcsol össze. Több szakaszból hosszabb út is felrajzolható.</p>
      <form className="km-gridform" onSubmit={e=>{
        e.preventDefault();const next=putRoute(desk,{...Object.fromEntries(new FormData(e.currentTarget)),id:crypto.randomUUID()},places);
        if(next===desk){setError("Válassz két különböző végpontot.");return;}
        change(next);setError("");e.currentTarget.reset();
      }}>
        <label>Útvonal neve<input name="title" required maxLength={120}/></label>
        <label>Útvonal típusa<select name="kind"><option value="trade">Kereskedelmi út</option><option value="path">Egyéb út</option></select></label>
        {["from","to"].map((id,i)=><label key={id}>{i===0?"Indulópont":"Végpont"}<select name={id} aria-label={i===0?"Indulópont":"Végpont"} required defaultValue=""><option value="">Válassz</option>
          {places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>)}
        <button type="submit">Útvonal mentése</button>
      </form>
      <ul className="km-records">{route.map(r=><li key={r.id}><div><strong>{r.title}</strong><small>{r.a.name} · {r.b.name}</small></div>
        <button type="button" onClick={()=>{if(window.confirm("Törlöd ezt az útvonalat?"))change({...desk,routes:desk.routes.filter(x=>x.id!==r.id)});}}>Útvonal törlése</button></li>)}</ul>
    </details>
  </section>;
}
