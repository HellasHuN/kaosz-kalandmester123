import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpen, Dices, Filter, Gem, Mountain, ScrollText, Search, Shield, X } from 'lucide-react';
import { adjudicate, applyCast, createState, fixture, formulas, prepare, resources, trial } from './rules.js';
import './style.css';

const storageKey = 'kaosz.granit.v1';
const labels = {success:'Sikeres varázslás',failure:'Sikertelen varázslás',pending:'KM-elbírálásra vár',
  'critical-success':'Abszolút siker','critical-failure':'Fatális rontás',backlash:'Rontás és visszahatás'};
const formLabels = {academic:'Akadémikus',sacred:'Szakrális'};
const types = [...new Set(formulas.map(spell => spell.type))];
const asset = (name) => `${import.meta.env.BASE_URL}granit/${name}.webp`;
const fold = value => value.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{Diacritic}/gu,'');
const epLabel = spell => spell.ep.kind === 'fixed' ? `${spell.ep.amount} Ep` : spell.ep.label ?? `${spell.ep.amount} Ep / ${spell.ep.unit}`;
const rollLabel = roll => roll === 100 ? '00' : String(roll).padStart(2,'0');

function readSave() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (Number.isSafeInteger(data?.activeEp) && Array.isArray(data.known)
      && Array.isArray(data.reserved) && Array.isArray(data.log)) return data;
  } catch { /* A tesztkarakter tölthető be sérült mentés esetén. */ }
  return createState();
}

function Modal({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="modal frame" onCancel={close}>
    <header><Gem size={21}/><h2>{title}</h2><button type="button" className="icon" aria-label="Bezárás" onClick={close}><X/></button></header>
    <div className="paper modal-content">{children}</div>
  </dialog>;
}

function SpellImage({ spell, className }) {
  return <img className={className} src={asset(spell.key)} alt="" draggable="false"/>;
}

function componentLabel(spell, componentFree) {
  if (componentFree) return spell.components.replace(/, anyagi.*$/u,'') + ' · anyagi komponens alóli mentesség';
  return spell.key === 'foldkozpont' ? 'szó + az őselemi szabály szerinti földkomponens' : spell.components;
}

function Fields({ spell, form, calc, componentFree }) {
  const fields = [
    ['Típus',spell.type],['Nehézség',calc.difficulty],['Esszenciaigény',epLabel(spell)],['Erő',calc.power],
    ['Hatótávolság',calc.range],['Komponensek',componentLabel(spell,componentFree)],['Elmondási idő',spell.castTime],['Hatóidő',spell.duration],
  ];
  return <><dl className="facts">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {form === 'sacred' && <p className="fine">A kikérés általános imája 1–3 perc invokáció, majd 10 szegmens minden kikért Ep után. Az áldozatot a papság szabályai határozzák meg.</p>}</>;
}

function ParameterFields({ spell, params, update, level, gm }) {
  const fertility = spell.key === 'termekenyseg-termeketlenseg';
  const metal = spell.key === 'femtaszitas';
  const parameter = spell.parameter && (!fertility || params.recipient === 'area') && (!metal || params.recipient === 'object');
  return <div className="parameters">
    {metal && <label>Célpont<select value={params.recipient ?? 'human'} onChange={e=>update('recipient',e.target.value)}>
      <option value="human">Emberméretű lény</option><option value="object">Tárgy</option><option value="other">Eltérő méretű lény · KM</option>
    </select></label>}
    {metal && params.recipient === 'other' && <label>KM által megállapított Ep<input disabled={!gm} type="number" min="1" value={params.approvedEp ?? ''} onChange={e=>update('approvedEp',e.target.valueAsNumber)}/></label>}
    {fertility && <><label>Célpont<select value={params.recipient ?? 'human'} onChange={e=>update('recipient',e.target.value)}>
      <option value="human">Személy</option><option value="area">Terület</option></select></label>
      <label>Hatás<select value={params.reverse ? 'reverse' : 'normal'} onChange={e=>update('reverse',e.target.value === 'reverse')}><option value="normal">Termékenység</option><option value="reverse">Terméketlenség</option></select></label></>}
    {parameter && <label>{spell.parameter[0]}<input type="number" min={spell.parameter[1]} max={fertility ? level : spell.parameter[2]}
      value={Number.isNaN(params.quantity) ? '' : params.quantity ?? spell.parameter[1]} onChange={e=>update('quantity',e.target.valueAsNumber)}/></label>}
    {spell.key === 'agyagallatok' && <label className="check"><input type="checkbox" checked={!!params.extended} onChange={e=>update('extended',e.target.checked)}/> Hatóidő duplázása (6 óra)</label>}
    {spell.key === 'homokvihar' && <label>Terep<select value={params.terrain ?? 'normal'} onChange={e=>update('terrain',e.target.value)}>
      <option value="normal">Szokásos terep</option><option value="desert">Sivatag</option><option value="sparse">Kevés por</option><option value="water">Víz vagy hó</option>
    </select></label>}
  </div>;
}

function CastPanel({ spell, state, form, gm, close, commit, startReservation }) {
  const [params,setParams] = useState(startReservation?.params ?? {});
  const [mode,setMode] = useState('auto');
  const [roll,setRoll] = useState('');
  const [confirmed,setConfirmed] = useState(false);
  const [message,setMessage] = useState('');
  const reservation = startReservation ?? state.reserved.find(item=>item.spellId===spell.id);
  const locked = form === 'sacred' && !!reservation;
  const selectedParams = locked ? reservation.params : params;
  const {calculation:calc, access, target, level, componentFree} = trial(state,spell,selectedParams,form);
  const { free, release } = resources(state);
  const preparing = form === 'sacred' && !locked;
  const insufficient = calc.ep !== null && (calc.ep > release || calc.ep > free + (locked ? reservation.calculation.ep : 0));
  const canSubmit = confirmed && access.allowed && (form === 'sacred' || access.recorded) && !insufficient
    && calc.ep !== null && (mode !== 'manual' || preparing || /^(00|0?[1-9]|[1-9][0-9]|100)$/.test(roll))
    && (selectedParams?.recipient !== 'other' || gm || locked);
  function submit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    const id = globalThis.crypto.randomUUID();
    const attempt = {id, spell, form, params:selectedParams, confirmed, gm, mode,
      roll:mode === 'auto' ? 1 + Math.floor(Math.random()*100) : roll === '00' ? 100 : Number(roll), reservationId:reservation?.id};
    const next = preparing ? prepare(state,attempt) : applyCast(state,attempt);
    if (next === state) {setMessage('A feltételek vagy a rendelkezésre álló Ep nem teszik lehetővé a műveletet.');return;}
    commit(next,preparing ? null : id,preparing ? 'A kérő ima rögzítve.' : '');
  }
  return <Modal title={(preparing ? 'Kérő ima' : 'Varázslás') + ' · ' + spell.name} close={close}>
    <form onSubmit={submit}>
      {!preparing && <fieldset><legend>Kérsz kockadobást?</legend><div className="segmented">
        {[['auto','Igen · automatikus'],['manual','Igen · kézi'],...(gm ? [['adjudicate','Nem · KM']] : [])].map(([key,label]) =>
          <label key={key}><input type="radio" name="roll-mode" value={key} checked={mode===key} onChange={()=>setMode(key)}/><span>{label}</span></label>)}
      </div>{mode === 'manual' && <label>Fizikai d100 eredménye<input inputMode="numeric" value={roll} onChange={e=>setRoll(e.target.value)} placeholder="01–99 vagy 00"/></label>}</fieldset>}
      {locked ? <p>A kérő imában rögzített paraméterek érvényesek.</p> :
        <ParameterFields spell={spell} params={params} update={(key,value)=>setParams(old=>({...old,[key]:value}))} level={level} gm={gm}/>}
      <div className="cost"><Gem/><strong>{calc.ep ?? '—'} Ep</strong><div>{calc.breakdown.length ? calc.breakdown.map(line=><div key={line}>{line}</div>) : 'A formula esszenciaigénye'}<br/>Célszám {target ?? '—'} / 100 · {calc.duration}</div></div>
      {calc.detail && <p>{calc.detail}</p>}
      {preparing && calc.ep != null && <p>Ima: 1–3 perc invokáció + {calc.ep * 10} szegmens könyörgés.</p>}
      <p>{spell.conditions}</p>
      {!preparing && <p>Komponensek: {componentLabel(spell,componentFree)}.</p>}
      <label className="check"><input checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} type="checkbox"/>
        {preparing ? 'Az ima és a papság feltételei teljesültek.' : 'A komponensek és a helyzeti feltételek teljesülnek.'}</label>
      {insufficient && <p role="alert">Kevés a szabad vagy felszabadítható Ep.</p>}
      {!access.allowed && <p role="alert">{access.reasons.join(' ')}</p>}
      {calc.ep === null && <p role="alert">A választott feltételekkel nincs meghatározott Ep-igény.</p>}
      {message && <p role="alert">{message}</p>}
      <div className="actions"><button type="button" onClick={close}>Mégsem</button><button className="gold" disabled={!canSubmit}>{preparing ? 'Kikérés rögzítése' : 'Varázslás indítása'}</button></div>
    </form>
  </Modal>;
}

function Result({ entry, close }) {
  const spell = formulas.find(item=>item.id===entry.spellId);
  const [initial] = useState(entry.outcome);
  const outcome = entry.ruling?.outcome ?? initial;
  const success = ['success','critical-success'].includes(outcome);
  return <section className={`result frame ${success ? 'success' : outcome === 'pending' ? 'pending' : 'failure'}`} aria-live="polite">
    <header><span>{success ? '✓' : outcome === 'pending' ? '◇' : '×'}</span><h2>{labels[outcome]}</h2><button className="icon" onClick={close} aria-label="Eredmény bezárása"><X size={18}/></button></header>
    <div className="paper"><strong>{entry.name}</strong>
      <p>{entry.roll != null ? `Dobás ${rollLabel(entry.roll)} / célszám ${entry.target}.` : 'KM-eljárás dobás nélkül.'} Felhasznált esszencia: {entry.ep} Ep.</p>
      {success && <><p>{entry.calculation.detail} {spell.effect}</p><p>Hatóidő: {entry.calculation.duration}.</p><p>A célpont vonatkozó mágikus ellenállását külön kell elbírálni.</p></>}
      {initial === 'critical-success' && <p>A szerencsés többlethatást a KM állapítja meg.</p>}
      {initial === 'critical-failure' && <p>Kötelező Sorsdobás. Jó sorsnál spontán mágia, semleges zónában visszahatás és kiégés, balsorsnál a KM állapítja meg a következményt.</p>}
      {initial === 'backlash' && <p>A célszámot legalább 30 ponttal vétette el. Spontán mágia és KM-elbírálás következik.</p>}
      {outcome === 'failure' && <p>A formula nem jött létre. Az elmondási idő eltelt.</p>}
      {entry.ruling && <p>KM: {entry.ruling.note}</p>}
    </div>
  </section>;
}

function Ruling({ entry, submit }) {
  const [outcome,setOutcome]=useState(entry.outcome.includes('success') ? 'success' : 'failure');
  const [note,setNote]=useState('');
  const [refund,setRefund]=useState(false);
  return <form className="ruling" onSubmit={e=>{e.preventDefault();submit(entry.id,{outcome,note,refund});}}>
    <label>Kimenet<select value={outcome} onChange={e=>setOutcome(e.target.value)}><option value="success">Siker</option><option value="failure">Kudarc</option></select></label>
    <label>KM-döntés<input required value={note} onChange={e=>setNote(e.target.value)}/></label>
    {entry.outcome === 'critical-success' && <label className="check"><input type="checkbox" checked={refund} onChange={e=>setRefund(e.target.checked)}/> Ep visszatér</label>}
    <button disabled={!note.trim()}>Döntés mentése</button>
  </form>;
}

function Spellbook({ state, gm, setGm, save, choose, cast, restore }) {
  const [onlyPending,setOnlyPending]=useState(false);
  return <section className="paper book" aria-label="Varázskönyv és KM-panel">
    <h2>Varázskönyv</h2><div className="book-columns">
      <div><h3>Elsajátított formulák</h3><ul className="book-list">{formulas.filter(s=>state.known.includes(s.id)).map(s=><li key={s.id}><button onClick={()=>choose(s)}>{s.name}</button></li>)}</ul>
        <h3>Kikért formulák</h3>{!state.reserved.length && <p>Nincs kikért formula.</p>}
        {state.reserved.map(entry=><div className="reservation" key={entry.id}><button onClick={()=>cast(formulas.find(s=>s.id===entry.spellId),entry)}>{formulas.find(s=>s.id===entry.spellId).name} · {entry.calculation.ep} Ep</button><button onClick={()=>save({...state,reserved:state.reserved.filter(item=>item!==entry)},'A kikérés törölve.')} aria-label="Kikérés törlése"><X size={17}/></button></div>)}
      </div>
      <div><h3>KM-panel</h3>
        <label className="check"><input type="checkbox" checked={gm} onChange={e=>setGm(e.target.checked)}/> KM szerep a helyi tesztben</label>
        <label className="check"><input type="checkbox" disabled={!gm} checked={state.specialized} onChange={e=>save({...state,specialized:e.target.checked},'Specializáció mentve.')}/> Kizárólagos Gránit-specializáció (anyagi komponens alóli mentesség)</label>
        <label className="check"><input type="checkbox" disabled={!gm} checked={state.sacredAllowed} onChange={e=>save({...state,sacredAllowed:e.target.checked},'Papsági jogosultság mentve.')}/> Papsági engedély a Gránit kódexhez</label>
        <p className="fine">A KM rögzítheti a könyv szerint már elsajátított formulát. Tanuláskor a KM határozza meg a körülményeket és a szükséges 2–10 egymás utáni sikert.</p>
        <label>Elsajátított formula rögzítése<select disabled={!gm} value="" onChange={e=>{if(e.target.value)save({...state,known:[...state.known,e.target.value]},'Az elsajátítás mentve.');}}>
          <option value="">Válassz formulát</option>{formulas.filter(s=>!state.known.includes(s.id)).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <div className="actions compact"><button onClick={()=>save(state,'Helyi mentés rögzítve.')}>Mentés</button><button onClick={restore}>Visszatöltés</button></div>
      </div></div>
    <h3>Varázslási napló</h3>
    <label className="check"><input type="checkbox" checked={onlyPending} onChange={e=>setOnlyPending(e.target.checked)}/> Függő KM-ügyek</label>
    {!state.log.length && <p>Még nincs rögzített varázslás.</p>}
    <ol className="log">{state.log.filter(entry=>!onlyPending || (!entry.ruling && !['success','failure'].includes(entry.outcome))).map(entry=><li key={entry.id}><strong>{entry.name}</strong> · {labels[entry.outcome]} · {entry.ep} Ep
      {entry.roll != null && <> · {rollLabel(entry.roll)} / {entry.target}</>}
      {entry.ruling ? <p>KM: {labels[entry.ruling.outcome]} · {entry.ruling.note}</p>
        : gm && <Ruling entry={entry} submit={(id,ruling)=>save(adjudicate(state,id,{...ruling,gm}),'KM-döntés mentve.')}/>}</li>)}</ol>
  </section>;
}

function App() {
  const [state,setState] = useState(readSave);
  const [gm,setGm] = useState(false);
  const [form,setForm] = useState('academic');
  const [view,setView] = useState('spells');
  const [query,setQuery] = useState('');
  const [type,setType] = useState('');
  const [knowledge,setKnowledge] = useState('');
  const [filter,setFilter] = useState(false);
  const [spellId,setSpellId] = useState('official:kobor');
  const [casting,setCasting] = useState(null);
  const [resultId,setResultId] = useState(null);
  const [status,setStatus] = useState('');
  const {activeEp,free,release,shield,zoneM} = resources(state);
  const visible = formulas.filter(s=>fold(s.name).includes(fold(query)) && (!type || s.type===type)
    && (!knowledge || state.known.includes(s.id)===(knowledge==='known')));
  const spell = visible.find(s=>s.id===spellId) ?? visible[0];
  const exam = spell && trial(state,spell,{},form);
  const result = state.log.find(item=>item.id===resultId);
  function save(next,message='') {
    try {localStorage.setItem(storageKey,JSON.stringify(next));}
    catch {setStatus('A helyi mentés nem sikerült.');return false;}
    setState(next);setStatus(message);return true;
  }
  function openCast(item, reservation) {
    setCasting({spell:item,form:reservation ? 'sacred' : form,reservation});
  }
  function select(item) {setSpellId(item.id);setView('spells');setQuery('');setType('');setKnowledge('');}
  return <main className="shell">
    <header className="hero frame"><div className="identity"><span className="crest"><Mountain aria-hidden="true"/></span><div><p>Földmágia</p><h1>Gránit kódex</h1></div></div>
      <dl className="resources"><div><dt>Aktív Ep</dt><dd>{activeEp}</dd></div><div><dt>Felszabadítható Ep</dt><dd>{release}</dd></div><div><dt>Szabad Ep</dt><dd>{free}</dd></div><div><dt>Esszenciapajzs</dt><dd>{shield}</dd></div></dl>
    </header>
    <nav className="navigation" aria-label="Kódex">
      <button className={view==='spells' ? 'gold' : ''} aria-current={view==='spells' ? 'page' : undefined} onClick={()=>setView('spells')}><ScrollText/> Varázslatok</button>
      <button className={view==='book' ? 'gold' : ''} aria-current={view==='book' ? 'page' : undefined} onClick={()=>setView('book')}><BookOpen/> Varázskönyv és KM</button>
    </nav>
    <div className="toolbar frame"><span className="character"><Shield size={18}/>{fixture.name} · Tesztkarakter · Zóna {zoneM} m</span>
      <label>Mágiaforma<select value={form} onChange={e=>setForm(e.target.value)}>{Object.entries(formLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>
    {status && <p className="status" role="status">{status}</p>}
    {view==='book' ? <Spellbook state={state} gm={gm} setGm={setGm} save={save} choose={select} cast={openCast} restore={()=>{setState(readSave());setResultId(null);setStatus('Helyi mentés visszatöltve.');}}/> :
      <><div className="filters frame">
        <label className="sr-only" htmlFor="spell-type">Varázslat típusa</label><select id="spell-type" value={type} onChange={e=>setType(e.target.value)}><option value="">Összes varázslat</option>{types.map(value=><option key={value}>{value}</option>)}</select>
        <label className="search"><Search size={19}/><input aria-label="Keresés a varázslatok között" placeholder="Keresés a varázslatok között…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <button className="icon" aria-label="Ismeret szerinti szűrés" aria-expanded={filter} onClick={()=>setFilter(!filter)}><Filter size={20}/></button>
        {filter && <label className="knowledge">Elsajátítás<select value={knowledge} onChange={e=>setKnowledge(e.target.value)}><option value="">Mindegyik</option><option value="known">Ismert</option><option value="unknown">Nem ismert</option></select></label>}
      </div>
      <div className="workspace">
        <aside className="spell-list frame" aria-label="Varázslatlista">{visible.map(item=><button key={item.id} className={`spell-row ${spell?.id===item.id ? 'selected' : ''}`}
          aria-pressed={spell?.id===item.id} onClick={()=>{setSpellId(item.id);setResultId(null);}}><SpellImage spell={item}/><span>{item.name}<small>{state.known.includes(item.id) ? 'Ismert' : 'Nem ismert'}</small></span></button>)}
          {!visible.length && <p>Nincs találat.</p>}</aside>
        <div className="right">{spell && <article className="paper detail"><div className="spell-top"><SpellImage spell={spell} className="seal"/><div><p className="folio">Alapkönyv · {spell.page}. oldal</p><h2>{spell.name}</h2><p>{spell.effect}</p></div></div>
          <Fields spell={spell} form={form} calc={exam.calculation} componentFree={exam.componentFree}/>
          <div className="condition"><strong>Feltételek</strong><p>{spell.conditions}</p>{!exam.access.allowed && <p>{exam.access.reasons.join(' ')}</p>}</div>
          <div className="actions"><span>Létrehozási célszám <strong>{exam.target ?? '—'}%</strong></span>
            <button className="gold" disabled={!exam.access.allowed || (form==='academic' && !exam.access.recorded)} onClick={()=>openCast(spell)}><Dices/>{form==='sacred' && !state.reserved.some(item=>item.spellId===spell.id) ? 'Kérő ima' : 'Elvarázsol'}</button></div>
        </article>}
        {result && <Result key={result.id} entry={result} close={()=>setResultId(null)}/>}</div>
      </div></>}
    <footer><Gem size={15}/> KÁOSZ · Gránit kódex</footer>
    {casting && <CastPanel {...casting} startReservation={casting.reservation} state={state} gm={gm} close={()=>setCasting(null)}
      commit={(next,id,message)=>{if(save(next,message)){setCasting(null);setResultId(id);setView('spells');if(id)requestAnimationFrame(()=>document.querySelector('.result')?.scrollIntoView({block:'nearest'}));}}}/>}
  </main>;
}

createRoot(document.getElementById('granit-root')).render(<App/>);
