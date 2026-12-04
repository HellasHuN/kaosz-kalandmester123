const text=(value,limit=120)=>typeof value==="string"?value.trim().slice(0,limit):"";
const object=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const optionalInt=(value,min=0,max=999999)=>{
  if(value==null||value==="")return null;
  const n=Number(value);
  return Number.isSafeInteger(n)&&n>=min&&n<=max?n:NaN;
};
const collection=value=>Array.isArray(value)?value.filter(object):[];
const status=["planned","running","paused","closed"];
export const bookUrl="https://www.fantasycentrum.hu/old/CHERUBION/kaosz_szerepjatek.pdf";
const names=["Rattern","Patkánysáska","Csontváz","Fapásztor","Fagydémon","Fertőhordozó","Ghoul","Lazarusgyík","Homokféreg","Humbaba","Hydra","Wyvern","Sen’hayre (érzelemorzó)","Wendigor","Váltott farkas (vérfarkas)"];
export const sourceBestiary=Object.freeze(names.map((name,index)=>Object.freeze({
  id:"book-"+(337+index),name,type:"Könyvi lény",origin:"book",page:336+index,source:bookUrl+"#page="+(337+index),
})));
const bookSet=new Set(sourceBestiary.map(x=>x.id));

export function readDesk(adventure) {
  const d=object(adventure?.desk)?adventure.desk:{};
  return {title:text(d.title)||"A ködbe veszett fogadó",place:text(d.place)||"",time:text(d.time,70),
    weather:text(d.weather,70),day:optionalInt(d.day,1,9999)||1,summary:text(d.summary,2000),
    status:status.includes(d.status)?d.status:"planned",
    showNpc:d.showNpc===true,showEnemies:d.showEnemies===true,
    events:collection(d.events).filter(e=>text(e.id)&&text(e.title)&&!Number.isNaN(optionalInt(e.segment,1))),
    encounters:collection(d.encounters).filter(e=>text(e.id)&&text(e.name)&&["npc","enemy"].includes(e.kind)),
    routes:collection(d.routes).filter(e=>text(e.id)&&text(e.title)&&text(e.from)&&text(e.to)),
    favorites:Array.isArray(d.favorites)?d.favorites.filter(x=>typeof x==="string"):[],
    mapImage:validImage(d.mapImage,820000)?d.mapImage:"", mapCaption:text(d.mapCaption,240),
  };
}
export function changeScene(d,input) {
  const title=text(input.title),day=optionalInt(input.day,1,9999);
  if(!title||!day||!status.includes(input.status))return d;
  return {...d,title,day,place:text(input.place),time:text(input.time,70),weather:text(input.weather,70),
    summary:text(input.summary,2000),status:input.status};
}
const put=(list,row)=>list.some(e=>e.id===row.id)?list.map(e=>e.id===row.id?row:e):[...list,row];
export function putEvent(d,input) {
  const id=text(input.id),title=text(input.title),segment=optionalInt(input.segment,1);
  if(!id||!title||Number.isNaN(segment)||!["planned","done"].includes(input.status))return d;
  return {...d,events:put(d.events,{id,title,segment,notes:text(input.notes,1600),status:input.status})};
}
export function putEncounter(d,input) {
  const id=text(input.id),name=text(input.name),segment=optionalInt(input.segment,1);
  const maxHp=optionalInt(input.maxHp,1,9999),hp=optionalInt(input.hp,0,9999);
  if(!id||!name||![input.kind].every(k=>["npc","enemy"].includes(k))||
    [segment,maxHp,hp].some(Number.isNaN)||(hp!=null&&maxHp!=null&&hp>maxHp))return d;
  return {...d,encounters:put(d.encounters,{id,name,segment,kind:input.kind,
    maxHp,hp:hp??maxHp,notes:text(input.notes,1600),sourceId:text(input.sourceId),
    visible:input.visible===true,active:input.active!==false})};
}
export function encounterSegments(d) {
  return d.encounters.filter(e=>e.active!==false&&Number.isSafeInteger(e.segment)&&e.segment>0).map(e=>({
    id:"encounter:"+e.id,name:e.name,kind:e.kind,segment:e.segment,
    visible:e.visible===true&&(e.kind==="npc"?d.showNpc:d.showEnemies),
  }));
}
export function playerSegments(entries,d) {
  return [...entries.filter(e=>e.visible),...encounterSegments(d).filter(e=>e.visible)].sort((a,b)=>a.segment-b.segment);
}
export function putRoute(d,input,markers) {
  const id=text(input.id),title=text(input.title),from=text(input.from),to=text(input.to);
  if(!id||!title||from===to||![from,to].every(v=>markers.some(e=>e.id===v)))return d;
  return {...d,routes:put(d.routes,{id,title,from,to,kind:input.kind==="trade"?"trade":"path"})};
}
export function validImage(value,max=270000) {
  return typeof value==="string"&&value.length<=max&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}
const fold=value=>String(value??"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLocaleLowerCase("hu");
export function bestiaryEntries(own,{query="",origin="",type="",habitat="",rating="",favorite=false,favorites=[]}={}) {
  return [...sourceBestiary,...own.filter(e=>!bookSet.has(e.id)).map(e=>({...e,origin:"own"}))].filter(e=>
    (!origin||e.origin===origin)&&(!type||e.type===type)&&(!habitat||e.habitat===habitat)&&
    (!rating||String(e.rating)===String(rating))&&(!favorite||favorites.includes(e.id)||e.favorite==="yes")&&
    fold(e.name+" "+e.type+" "+(e.habitat??"")).includes(fold(query.trim())));
}
export function timeline(entries, current, extra = []) {
  const rows=[...entries,...extra].filter(e=>Number.isSafeInteger(e.segment)&&e.segment>=0);
  const at=Number.isSafeInteger(current)?current:0;
  const ticks=Array.from({length:11},(_,i)=>Math.max(0,at-2)+i);
  return { at,ticks,upcoming:rows.filter(e=>e.segment>=at).sort((a,b)=>a.segment-b.segment),
    rows:rows.sort((a,b)=>a.segment-b.segment) };
}
