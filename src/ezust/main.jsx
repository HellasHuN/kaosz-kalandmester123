import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpen, Compass, Eclipse, Hourglass, Search, Shield, Sparkles } from 'lucide-react';
import { acquire, fresh, resolve, resources, silverSpells, start } from './rules.js';
import { art, CastModal, outcomeLabel, Result, SpellDetail } from './SpellViews.jsx';
import './silver.css';

const saveKey = 'kaosz-ezust-v1';
function load() {
  try {
    const state = JSON.parse(localStorage.getItem(saveKey));
    if (state && Number.isFinite(state.ep) && Array.isArray(state.known) && Array.isArray(state.log) && state.prayers) return state;
  } catch {
    // Storage can be unavailable in private or sandboxed browsing.
  }
  return fresh();
}
const schoolIcons = {'Térmágia':Compass, 'Időmágia':Hourglass, 'Anyagmágia':Eclipse};
const normalize = value => value.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu, '');
function App() {
  const [state,setState] = useState(load);
  const [query,setQuery] = useState('');
  const [school,setSchool] = useState('');
  const [known,setKnown] = useState('');
  const [selected,select] = useState(silverSpells[0].id);
  const [form,setForm] = useState('academic');
  const [km,setKm] = useState(false);
  const [view,setView] = useState('codex');
  const [modal,setModal] = useState('');
  const [notice,setNotice] = useState('');
  const [note,setNote] = useState('');
  const [ruling,setRuling] = useState('');
  const [pending,setPending] = useState('');
  const [mobile,setMobile] = useState('all');
  const isKnown = spell => form === 'academic' ? state.known.includes(spell.id) : Boolean(state.prayers[spell.id]);
  const visible = silverSpells.filter(spell => normalize(spell.name).includes(normalize(query.trim())) && (!school || spell.school === school) &&
    (!known || isKnown(spell) === (known === 'yes')));
  const spell = visible.find(s=>s.id === selected) ?? visible[0];
  const money = resources(state);
  const entry = state.log.at(-1);
  function update(next) {
    setState(next);
    try {
      localStorage.setItem(saveKey,JSON.stringify(next));
      setNotice('');
    } catch {
      setNotice('A helyi mentés nem érhető el.');
    }
  }
  function finish(context) {
    if (!isKnown(spell)) {
      const next = acquire(state,spell,context.params,form,context.confirmed && (form === 'sacred' || km));
      if (next === state) return false;
      update(next);
      setModal('');
      return true;
    }
    const next = start(state,{...context, spell,form,km,id:crypto.randomUUID()});
    if (next === state) return false;
    update(next);
    setModal('result');
    return true;
  }

  return <div className="codex">
    <header className="hero">
      <div className="identity"><div className="crest" aria-hidden="true"><Compass /></div><div><p>KÁOSZ</p><h1>Ezüst kódex</h1><span>Tér-, idő- és anyagmágia</span></div></div>
      <div aria-label="Esszencia" className="essence">{[['Aktív Ep',state.ep],['Felszabadítható Ep',money.release],['Szabad Ep',money.free],['Esszenciapajzs',money.shield]].map(([title,value])=><div key={title}><span>{title}</span><b>{value}</b></div>)}</div>
    </header>
    <nav className="nav" aria-label="Kódex">
      <button aria-pressed={view==='codex'} onClick={()=>setView('codex')}><Sparkles /> Varázslatok</button>
      <button aria-pressed={view==='book'} onClick={()=>setView('book')}><BookOpen /> Varázskönyv</button>
      <button aria-pressed={view==='km'} onClick={()=>setView('km')}><Shield /> KM-panel</button>
    </nav>
    {notice && <p className="notice" role="status">{notice}</p>}
    {view === 'codex' ? <>
      <div className="filters">
        <label><span className="sr-only">Mágiaforma</span><select value={form} onChange={e=>setForm(e.target.value)}><option value="academic">Akadémikus mágia</option><option value="sacred">Szakrális mágia</option></select></label>
        <label className="search"><Search /><input aria-label="Varázslat keresése" placeholder="Keresés a varázslatok között…" value={query} onChange={e=>setQuery(e.target.value)} /></label>
        <label><span className="sr-only">Mágikus terület</span><select value={school} onChange={e=>setSchool(e.target.value)}><option value="">Minden terület</option>{Object.keys(schoolIcons).map(s=><option key={s}>{s}</option>)}</select></label>
        <label><span className="sr-only">Ismeret</span><select value={known} onChange={e=>setKnown(e.target.value)}><option value="">Mindegyik formula</option><option value="yes">{form === 'academic' ? 'Ismert' : 'Kikért'}</option><option value="no">{form === 'academic' ? 'Nem ismert' : 'Nincs kikérve'}</option></select></label>
      </div>
      {state.chain && <p className="notice">Késleltetés előkészítve · {silverSpells.find(s=>s.id === state.chain.spellId)?.name} · {state.chain.delay} szegmens <button onClick={()=>update({...state,chain:null})}>Megszakítás</button></p>}
      <div className="mobile-views"><button aria-pressed={mobile==='all'} onClick={()=>setMobile('all')}>Áttekintés</button><button aria-pressed={mobile==='list'} onClick={()=>setMobile('list')}>Lista</button><button aria-pressed={mobile==='detail'} onClick={()=>setMobile('detail')}>Adatlap</button></div>
      <main className={`workspace view-${mobile}`}>
        <aside className="grimoire" aria-label="Varázslatlista">{visible.length ? visible.map(item=>{
          const Icon = schoolIcons[item.school];
          return <button className="spell-row" key={item.id} aria-pressed={item===spell} data-school={item.school} onClick={()=>{select(item.id);setMobile('detail');}}>
            <img src={art(item)} alt="" /><span><strong>{item.name}</strong><small><Icon /> {item.school}{!isKnown(item) ? ' · ' + (form==='academic' ? 'Nem ismert' : 'Nincs kikérve') : ''}</small></span>
            {item.key==='kesleltetes' && <b title="Kapcsolódó formula">◇</b>}
          </button>;
        }) : <p>Nincs találat.</p>}</aside>
        {spell && <SpellDetail spell={spell} state={state} form={form} open={()=>setModal('cast')} />}
      </main>
    </> : <main className="parchment archive">
      <h2>{view==='book' ? 'Varázskönyv' : 'KM-panel'}</h2>
      {view==='km' && <>
        <p>Helyi tesztkarakter · akadémikus Mágiahasználat és Elhivatottság 10. szint · testmagasság 1,80 m · testszélesség 0,55 m</p>
        <label className="confirmation"><input type="checkbox" checked={km} onChange={e=>setKm(e.target.checked)} /> KM-szerep a helyi tesztben</label>
        <label className="confirmation"><input type="checkbox" disabled={!km} checked={state.specialized} onChange={e=>update({...state,specialized:e.target.checked})} /> Ezüst szakosodás (TESZT 1.0 háziszabály)</label>
        <h3>Függő elbírálások</h3>
        {state.log.filter(e=>e.pending).length ? <form onSubmit={e=>{e.preventDefault();update(resolve(state,pending,note,km,ruling));setNote('');setPending('');setRuling('');}}>
          <label>Varázslás<select aria-label="Varázslás" required value={pending} onChange={e=>setPending(e.target.value)}><option value="">Válassz</option>{state.log.filter(e=>e.pending).map(e=><option key={e.id} value={e.id}>{e.name} · {outcomeLabel[e.outcome]} · {e.roll===100?'00':e.roll}</option>)}</select></label>
          <label>Következmény és Sorspróba, ha szükséges<textarea aria-label="Következmény és Sorspróba, ha szükséges" required value={note} onChange={e=>setNote(e.target.value)} /></label>
          <label>Eredmény felülbírálása<select value={ruling} onChange={e=>setRuling(e.target.value)} disabled={!km}><option value="">A dobás eredménye marad</option><option value="success">KM szerint siker</option><option value="failure">KM szerint kudarc</option></select></label>
          <button className="primary" disabled={!km}>Elbírálás mentése</button>
        </form> : <p>Nincs függőben lévő elbírálás.</p>}
        {km && <details><summary>Tesztkarakter szerkesztése</summary><label>Aktív Ep<input type="number" min="0" max={money.activeEp} value={state.ep} onChange={e=>{
          const ep=Number(e.target.value);
          const reserved=state.ep-money.free;
          if(Number.isInteger(ep)&&ep>=reserved&&ep<=money.activeEp) update({...state,ep});
        }} /></label><div className="known-list">{silverSpells.map(s=><label key={s.id}><input type="checkbox" checked={state.known.includes(s.id)} onChange={()=>update({...state,known:state.known.includes(s.id)?state.known.filter(id=>id!==s.id):[...state.known,s.id]})} /> {s.name}</label>)}</div></details>}
      </>}
      {view==='book' && <><h3>Elsajátított formulák</h3><ul className="known-list">{silverSpells.filter(s=>state.known.includes(s.id)).map(s=><li key={s.id}>{s.name}</li>)}</ul>
        <h3>Kikért formulák</h3>{Object.keys(state.prayers).length ? <ul>{silverSpells.filter(s=>state.prayers[s.id]).map(s=><li key={s.id}>{s.name} · {state.prayers[s.id].ep} Ep</li>)}</ul> : <p>Nincs kikért formula.</p>}</>}
      <h3>Varázslási napló</h3>
      {state.log.length ? <ol className="journal">{[...state.log].reverse().map(e=><li key={e.id}><strong>{e.name} · {outcomeLabel[e.outcome]}</strong>
        <span>{new Date(e.recordedAt).toLocaleString('hu-HU')} · {e.form==='academic'?'akadémikus':'szakrális'} · {e.ep} Ep · Dobás {e.roll===100?'00':e.roll??'KM'} / {e.target}</span>
        <p>{e.effect}</p>{e.linked && <p>Kapcsolódó formula: {e.linked}</p>}{e.delayedBy && <p>Késleltetés: {e.delayedBy} szegmens</p>}{e.pending && <p>KM-elbírálásra vár.</p>}{e.ruling && <p>KM: {e.ruling}{e.originalOutcome !== e.outcome && ` · Eredeti próba: ${outcomeLabel[e.originalOutcome]}`}</p>}</li>)}</ol> : <p>Még nincs rögzített varázslás.</p>}
      <footer><button onClick={()=>{try {localStorage.setItem(saveKey,JSON.stringify(state));setNotice('A helyi állapot mentve.');} catch {setNotice('A helyi mentés nem érhető el.');}}}>Mentés</button><button onClick={()=>{setState(load());setNotice('A helyi állapot betöltve.');}}>Visszatöltés</button></footer>
    </main>}
    <div className="bottom" aria-hidden="true">✧　✦　✧</div>
    {modal==='cast' && <CastModal spell={spell} state={state} update={update} form={form} km={km} close={()=>setModal('')} finish={finish} />}
    {modal==='result' && <Result entry={entry} close={()=>setModal('')} />}
  </div>;
}
createRoot(document.getElementById('silver-root')).render(<App />);
