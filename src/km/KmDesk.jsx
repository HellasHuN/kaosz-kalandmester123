import {useState} from "react";
import {BookOpen,Calendar,ClipboardList,Compass,Dices,Map,MessageCircle,ScrollText,Settings,Shield,Swords,Users,UserRound} from "lucide-react";
import {addMessage,conversationFor,markConversationRead,unreadMessages} from "../teszt/localAdventure.js";
import Overrides from "../teszt/Overrides.jsx";
import {SecretTrials} from "../teszt/TrialTools.jsx";
import {CreatureGenerator} from "../teszt/FieldTools.jsx";
import {CharacterList,DeskTimeline,Encounters,Events,SceneOverview} from "./SceneTools.jsx";
import KmBestiary from "./KmBestiary.jsx";
import KmAtlas from "./KmAtlas.jsx";
import {bestiaryEntries,putEncounter,readDesk} from "./desk.js";
import "./km.css";

const links=[
  ["overview","Kaland áttekintése",Compass],
  ["characters","Játékoskarakterek",Users,"Betöltött karakterlapok"],
  ["actors","NPC-k és ellenfelek",UserRound,"Aktív szereplők és állapotuk"],
  ["events","Kalandesemények",Calendar,"Jelenethez időzített események"],
  ["segments","Harci szegmensek",Swords,"Közös idővonal és láthatóság"],
  ["map","Világtérkép",Map],
  ["bestiary","Bestiárium",BookOpen,"Könyvi adattár és saját lények"],
  ["generator","Generátor",Dices],
  ["messages","Üzenetek",MessageCircle],
  ["trials","Titkos próbák",Shield],
  ["overrides","Felülbírálások",ClipboardList],
  ["notes","KM-jegyzetek",ScrollText],
  ["settings","Beállítások",Settings],
].map(([id,label,icon,detail])=>({id,label,icon,detail,home:Boolean(detail)}));

const quickMessages=["Kérlek, dobj próbát.","A karaktered valami szokatlant észlel.","A következő cselekvésed előtt várd meg a KM jelzését."];

export default function KmDesk({characters,adventure,onChange,onOpenCharacter,initialTab="overview",initialCharacterId,
  onTabChange,onRecipientChange,onReturnHome,viewMemory,saveView,preview=false}){
  const [tab,setTab]=useState(links.some(x=>x.id===initialTab)?initialTab:"overview");
  const [recipient,setRecipient]=useState(String(initialCharacterId??""));
  const [draft,setDraft]=useState("");
  const desk=readDesk(adventure);
  const own=adventure.bestiary??[];
  const selected=characters.find(c=>String(c.id)===recipient)??characters[0];
  const unread=characters.reduce((sum,c)=>sum+unreadMessages(adventure,c.id,"km"),0);
  const change=next=>onChange({...adventure,desk:next});
  function open(next,id){
    setTab(next);onTabChange?.(next);
    if(id!=null){setRecipient(String(id));onRecipientChange?.(id);}
    if(next==="messages"){
      const read=markConversationRead(adventure,id??selected?.id,"km");
      if(read!==adventure)onChange(read);
    }
  }
  return <section className="test-panel campaign-surface km-desk">
    <header className="km-banner"><p className="km-kicker">KÁOSZ SZEREPJÁTÉK · {preview?"KÜLÖN KM-TESZT":"TESZT 1.4"}</p><h1>Kalandmesteri irányítópult</h1></header>
    <div className="km-layout">
      <nav className="km-nav" aria-label="Kalandmesteri eszközök">{links.map(({id,label,icon:Icon})=><button type="button" key={id}
        aria-pressed={tab===id} onClick={()=>open(id)}><Icon aria-hidden="true" size={17}/>{label}
        {id==="messages"&&unread>0&&<span aria-label={unread+" olvasatlan üzenet"}> ({unread})</span>}</button>)}</nav>
      <div className="km-body">
        {tab==="overview"&&<SceneOverview {...{desk,characters,adventure,change,links,open,unread}}/>}
        {tab==="characters"&&<CharacterList characters={characters} openCharacter={onOpenCharacter} message={id=>open("messages",id)} trial={id=>open("trials",id)}/>}
        {tab==="actors"&&<Encounters desk={desk} entries={bestiaryEntries(own)} change={change}/>}
        {tab==="events"&&<Events desk={desk} change={change} current={adventure.combatClock?.at??adventure.currentSegment??1}/>}
        {tab==="segments"&&<DeskTimeline {...{desk,change,adventure,characters,onChange}}/>}
        {tab==="map"&&<>
          <p className="km-notice">Próbanézet. A térkép végleges tartalmáról és működéséről még egyeztetünk. <a href="https://www.fantasycentrum.hu/old/CHERUBION/worluk_vilagterkepe.pdf" target="_blank" rel="noopener noreferrer">Worluk teljes világtérképe (forrás, PDF)</a></p>
          <KmAtlas desk={desk} change={change} markers={adventure.markers??[]} onMarkers={(markers,removedId)=>onChange({...adventure,markers,
            desk:removedId?{...desk,routes:desk.routes.filter(x=>x.from!==removedId&&x.to!==removedId)}:desk})}/>
        </>}
        {tab==="bestiary"&&<KmBestiary entries={own} change={bestiary=>onChange({...adventure,bestiary})} desk={desk} changeDesk={change}
          viewMemory={viewMemory} saveView={saveView} addActor={e=>{
            change(putEncounter(desk,{id:crypto.randomUUID(),sourceId:e.id,name:e.name,kind:"enemy",active:true}));open("actors");
          }}/>}
        {tab==="generator"&&<CreatureGenerator onSave={entry=>onChange({...adventure,bestiary:[...own,entry]})}/>}
        {tab==="overrides"&&<Overrides characters={characters} entries={adventure.overrides??[]} onChange={overrides=>onChange({...adventure,overrides})}/>}
        {tab==="trials"&&<SecretTrials key={selected?.id} initialActorId={selected?.id} characters={characters} history={adventure.trials??[]} overrides={adventure.overrides??[]}
          onRecord={record=>onChange({...adventure,trials:[...(adventure.trials??[]),record]})}/>}
        {tab==="notes"&&<section><h2>KM-jegyzetek</h2><label>KM-jegyzet<textarea rows={10} value={adventure.notes}
          onChange={e=>onChange({...adventure,notes:e.target.value})}/></label></section>}
        {tab==="messages"&&<section><h2>Üzenetek</h2><p>Helyi szimuláció ebben a böngészőben. Az üzenetekhez nincs szerveroldali hozzáférés-védelem.</p>
          <label>Karakter<select value={selected?String(selected.id):""} onChange={e=>{setDraft("");open("messages",e.target.value);}}>
            {characters.map(c=><option key={c.id} value={String(c.id)}>{c.name}</option>)}</select></label>
          {!conversationFor(adventure,selected?.id).length?<p>Nincsenek üzenetek.</p>:<ul className="test-messages">{conversationFor(adventure,selected?.id).map((m,index)=>
            <li key={index}><strong>{m.author==="km"?"KM":selected?.name}</strong>{" "}<time dateTime={m.sentAt}>{new Date(m.sentAt).toLocaleString("hu-HU")}</time><p>{m.text}</p></li>)}</ul>}
          <form onSubmit={e=>{e.preventDefault();const next=addMessage(adventure,selected?.id,"km",draft,new Date().toISOString());
            if(next!==adventure){onChange(next);setDraft("");}}}>
            <label>Üzenet<textarea required maxLength={2000} value={draft} onChange={e=>setDraft(e.target.value)}/></label>
            <label>Gyorsüzenet a szerkesztőbe<select value="" onChange={e=>{const msg=e.target.value;if(quickMessages.includes(msg))setDraft(old=>(old?old+"\n"+msg:msg).slice(0,2000));}}>
              <option value="">Válassz sablont</option>{quickMessages.map(x=><option key={x}>{x}</option>)}</select></label>
            <button type="submit" disabled={!selected||!draft.trim()}>Küldés</button>
          </form>
        </section>}
        {tab==="settings"&&<section><h2>Beállítások</h2><p>{preview?"A teszt csak a KM-felületet tartalmazza. A próbaadatok ebben a böngészőben maradnak.":"A kaland adatai helyben mentődnek. Ez nem online játékszoba."}</p>
          {onReturnHome&&<button type="button" onClick={()=>{if(window.confirm("Biztosan visszalépsz a főmenübe? A kaland adatai megmaradnak."))onReturnHome();}}>Vissza a főmenübe</button>}</section>}
      </div>
    </div>
  </section>;
}
