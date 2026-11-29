import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpen, Dice5, Filter, ScrollText, Search, Shield, Sparkles, X } from 'lucide-react';
import { available, backlash, boostFields, formulas, initial, parameters, percentile, prayerKey, quote, resistance, targetNumber, transact } from './rules.js';
import './style.css';

const storageKey = 'kaosz.kigyoko.v1';
const snapshotKey = storageKey + '.snapshot';
const labels = {
  success:'Sikeres varázslás!', failure:'Sikertelen varázslás!', 'critical-success':'Abszolút siker!',
  'critical-failure':'Fatális rontás!', pending:'KM-elbírálásra vár', interrupted:'Megszakított varázslás',
  affected:'A pajzs nem védte ki', resisted:'A célpont ellenállt', reflected:'Tükröződés – KM-elbírálás',
  partial:'Részben kivédett hatás', waived:'Megnyitott esszenciapajzs', immune:'A célpont nem fogékony',
};
const succeeded = result => result === 'success' || result === 'critical-success';
const normalize = value => value.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu, '');
const roll = sides => Math.floor(Math.random() * sides) + 1;
const number = value => value === '' || value == null ? null : Number(value);
const rollInput = value => value === '00' ? 100 : /^\d{1,3}$/u.test(value) ? Number(value) : null;
const validRoll = value => Number.isInteger(value) && value >= 1 && value <= 100;
const displayRoll = value => value === 100 ? '00' : String(value).padStart(2, '0');
const read = (key = storageKey) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.version === 1 && Array.isArray(saved.state?.log) && Array.isArray(saved.state?.prayers) && Array.isArray(saved.state?.known)) return saved.state;
  } catch { /* Offline storage may be unavailable. */ }
  return key === storageKey ? initial() : null;
};
const artImages = import.meta.glob('./art/*.webp', { eager:true, import:'default' });

function Art({ spell }) {
  const src = artImages[`./art/${spell.key}.webp`];
  return <span className={`spell-art ${spell.tone}`} aria-hidden="true">{src ? <img src={src} alt="" /> : spell.glyph}</span>;
}

function Resources({ state }) {
  return <dl className="resources">
    <div><dt>Aktív Ep</dt><dd>{state.ep}</dd></div>
    <div><dt>Felszabadítható Ep</dt><dd>{Math.min(state.release,state.ep)}</dd></div>
    <div><dt>Szabad Ep</dt><dd>{available(state)}</dd></div>
    <div><dt>Esszenciapajzs</dt><dd>{state.shield}</dd></div>
  </dl>;
}

function SpellDetail({ spell, state, form, open }) {
  const spec = quote(spell, {}, form === 'academic' ? state.level : state.devotion);
  const target = targetNumber(state, spell, spec.difficulty, form);
  return <article className="parchment detail" id="spell-detail">
    <div className="spell-title">
      <Art spell={spell} />
      <div><div className={`eyebrow ${spell.tone}`}>{spell.tone} mágia · {spell.page}. oldal</div>
        <h2>{spell.name}</h2><p>{spell.type}</p>
      </div>
    </div>
    <p className="effect">{spell.effect}</p>
    <dl className="stats">
      <div><dt>Nehézség</dt><dd>{spell.difficulty}</dd></div>
      <div><dt>Alapváltozat célszáma</dt><dd>{target == null ? 'KM dönt' : target + '%'}</dd></div>
      <div><dt>Esszenciaigény</dt><dd>{spell.ep.label ?? (spell.ep.amount + ' Ep' + (spell.ep.unit ? ' / ' + spell.ep.unit : ''))}</dd></div>
      <div><dt>Erő</dt><dd>{spell.power}</dd></div>
      <div><dt>Hatótávolság</dt><dd>{spell.range}</dd></div>
      <div><dt>Elmondási idő</dt><dd>{spell.castTime}</dd></div>
      <div><dt>Hatóidő</dt><dd>{spell.duration}</dd></div>
      <div><dt>Komponensek</dt><dd>{spell.components}{spell.materials && ' · ' + spell.materials}</dd></div>
      <div><dt>Mágikus ellenállás</dt><dd>{spell.type === 'önmagára ható' && spell.key !== 'iszonyataura' ? 'Önmagára hat' : 'Az érintett célpontoknál külön elbírálás'}</dd></div>
    </dl>
    <button className="primary cast" onClick={open}><Sparkles size={19} /> Elvarázsol</button>
  </article>;
}

function Options({ spell, input, set }) {
  const units = parameters(spell);
  const boost = boostFields[spell.key];
  const variant = {
    'ellenseg-erzekelese-erzekelhetetlen-ellenseg': [['detect','Érzékelés'],['conceal','Érzelmek elfedése']],
    'alyak-rozsaszirom-pecsetje': [['seal','Pecsét'],['throw','Eldobott rózsaszirom']],
    'alomuzes': [['normal','Közönséges álom'],['magic','Mágikus álom'],['feign','Tetszhalál'],['stasis','Sztázis']],
  }[spell.key];
  const isCommand = ['parancsvarazs','parancsolo-szem'].includes(spell.key);
  const isMemory = ['hamis-emlek','orok-feledes'].includes(spell.key);
  return <>
    {variant && <label>Alkalmazás<select value={input.variant ?? variant[0][0]} onChange={e => set('variant', e.target.value)}>{variant.map(([value,name]) => <option key={value} value={value}>{name}</option>)}</select></label>}
    {units && <label>{units[0]}<input type="number" min="1" max={units[1]} value={input.units ?? 1} onChange={e => set('units', number(e.target.value))} /></label>}
    {boost && <label>Erő fokozása<select value={input.boost ?? 1} onChange={e => set('boost', Number(e.target.value))}>
      {Array.from({length:boost}, (_,i) => <option key={i} value={i+1}>{i ? (i+1) + '×' : 'Alap'}</option>)}
    </select></label>}
    {spell.key === 'alom' && <label className="check"><input type="checkbox" checked={input.reach ?? false} onChange={e => set('reach', e.target.checked)}/> Dupla hatótáv</label>}
    {spell.key === 'alomuzes' && input.variant && input.variant !== 'normal' && ['ep','difficulty','power'].map((key,i) =>
      <label key={key}>A kiváltó hatás {['Ep-költsége','nehézsége','Ereje'][i]}
        <input type="number" min="1" value={input.source?.[key] ?? ''} onChange={e => set('source', {...input.source,[key]:number(e.target.value)})} />
      </label>)}
    {(isCommand || isMemory) && <label>{isCommand ? 'Parancs' : 'Emlék témája'}<input value={input.description ?? ''} onChange={e => set('description',e.target.value)} /></label>}
  </>;
}

function TargetInput({ row, index, change }) {
  return <fieldset className="target">
    <legend>{index + 1}. célpont</legend>
    <label>Név<input value={row.name ?? ''} onChange={e => change({name:e.target.value})} /></label>
    <label>Elbírálás<select value={row.mode ?? ''} onChange={e => change({mode:e.target.value})}>
      <option value="">KM vagy célpontadat szükséges</option><option value="shield">Esszenciapajzs-próba</option>
      <option value="natural">Természetes ellenállás</option><option value="waived">Sikeres Tudatpróba / megnyitott pajzs</option>
      <option value="immune">Nem fogékony célpont</option>
    </select></label>
    {['shield','natural'].includes(row.mode) && <>
      <label>{row.mode === 'natural' ? 'Ellenállás (10–30%)' : 'Aktuális esszenciapajzs'}<input type="number" min="0" value={row.shield ?? ''} onChange={e => change({shield:number(e.target.value)})}/></label>
      <label>Ellenállás dobása<input type="number" min="1" max="100" value={row.roll ?? ''} onChange={e => change({roll:number(e.target.value)})}/></label>
    </>}
  </fieldset>;
}

function targetOutcome(row,power) {
  if (row.mode === 'waived' || row.mode === 'immune') return { outcome:row.mode };
  if (row.mode === 'shield' && Number.isInteger(row.shield) && row.shield >= 0) return resistance(row.shield,row.roll,power);
  if (row.mode === 'natural' && Number.isInteger(row.shield) && row.shield >= 10 && row.shield <= 30 && validRoll(row.roll)) {
    return { outcome:row.roll <= row.shield ? 'resisted' : 'affected', remaining:row.shield };
  }
  return { outcome:'pending' };
}

function Casting({ state, setState, spell, form, close, km, report }) {
  const [input, setInput] = useState({});
  const [dice, setDice] = useState('automatic');
  const [manual, setManual] = useState('');
  const [condition, setCondition] = useState(false);
  const [targets, setTargets] = useState([]);
  const [decision, setDecision] = useState('success');
  const [note, setNote] = useState('');
  const [started, setStarted] = useState(false);
  const [allowOverflow, setAllowOverflow] = useState(false);
  const dialog = React.useRef(null);
  React.useEffect(() => { dialog.current.showModal(); }, []);
  const level = form === 'academic' ? state.level : state.devotion;
  const spec = quote(spell,input,level);
  const practice = form === 'academic' && !state.known.includes(spell.id) ? state.learning?.[spell.id] : null;
  const difficulty = spec && spec.difficulty + (practice?.modifier ?? 0);
  const target = spec && targetNumber(state,spell,difficulty,form);
  const overflow = Boolean(spec && spec.ep > state.release && form === 'academic' && km && allowOverflow && dice !== 'decision');
  const entry = { spellId:spell.id, form, ep:spec?.ep, input, overflow, practice:Boolean(practice) };
  const prayer = state.prayers.find(item => prayerKey(item) === prayerKey(entry));
  const known = form === 'academic' ? (state.known.includes(spell.id) || practice) && state.level > 0 : state.sacredAllowed && Boolean(state.patron) && state.devotion > 0;
  const self = spell.type === 'önmagára ható' && spell.key !== 'iszonyataura';
  const counted = ['kozos-tudat','felelem','felelemtol-vedo-varazs','alom','alomuzes'].includes(spell.key);
  const several = ['tundesikoly','iszonyataura','almot-hozo-kod','alyak-rozsaszirom-pecsetje'].includes(spell.key)
    || (spell.key === 'ellenseg-erzekelese-erzekelhetetlen-ellenseg' && input.variant !== 'conceal');
  const targetCount = Math.min(counted ? (input.units ?? 1) : several ? Math.max(1,targets.length) : 1, 30);
  const recipients = Array.from({length:targetCount}, (_,i) => targets[i] ?? {});
  const wordCap = {parancsvarazs:2,'parancsolo-szem':6}[spell.key];
  const validWords = !wordCap || (input.description?.trim() && input.description.trim().split(/\s+/u).length <= wordCap);
  const energy = spec && (spec.ep <= state.release || overflow) && spec.ep <= available(state) + (prayer?.ep ?? 0);
  const qualified = known && energy && condition && validWords && target != null && (dice !== 'decision' || (km && note.trim()));
  const set = (key,value) => setInput(old => ({...old,[key]:value}));
  const setTarget = (i,patch) => setTargets(old => {
    const copy = [...old];
    copy[i] = {...copy[i],...patch};
    return copy;
  });
  function submit(type) {
    const rolled = type !== 'cast' || dice === 'decision' ? null : dice === 'manual' ? rollInput(manual) : roll(100);
    const result = type === 'interrupt' ? 'interrupted' : rolled === null ? decision : percentile(rolled,target);
    const id = crypto.randomUUID();
    const outcome = succeeded(result) && !self ? recipients.map((row,i) => ({ name:row.name || `${i+1}. célpont`, ...targetOutcome(row,spec.power) })) : [];
    const duration = spell.key === 'parancsolo-szem' && succeeded(result) ? roll(6) + ' perc (1d6)' : spec?.duration;
    const item = { ...entry, id, rolled, target, outcome, duration, note, at:new Date().toISOString() };
    setState(prev => transact(prev,{type:type === 'interrupt' ? 'cast' : type, entry:item, qualified:Boolean(qualified), result}));
    if (type !== 'pray') { report(id); close(); }
  }
  return <dialog ref={dialog} onCancel={event => {event.preventDefault(); if (!started) close();}} aria-labelledby="casting-title" className="casting">
    <header><Dice5 size={21}/><h2 id="casting-title">{spell.name}</h2><button aria-label="Bezárás" disabled={started} onClick={close}><X size={21}/></button></header>
    <div className="parchment cast-body">
      <p className="mode-label">{form === 'academic' ? 'Akadémikus mágia' : 'Szakrális mágia · ' + state.patron}</p>
      <fieldset disabled={started} className="cast-fields">
        <legend>Formula beállításai</legend>
        <Options spell={spell} input={input} set={set}/>
        <label className="check"><input type="checkbox" checked={condition} onChange={e => setCondition(e.target.checked)} /> A komponensek és a használati feltételek teljesülnek</label>
      </fieldset>
      <details open={false}><summary>Feltételek és következmények</summary><p>{spell.components}{spell.materials && ' · ' + spell.materials}. {spell.effect}</p></details>
      {spec && <dl className="quote">
        <div><dt>Esszencia</dt><dd>{spec.ep} Ep</dd></div><div><dt>Nehézség</dt><dd>{difficulty}</dd></div>
        <div><dt>Erő</dt><dd>{spec.power}</dd></div><div><dt>Célszám</dt><dd>{target}%</dd></div>
        <div><dt>Hatótáv</dt><dd>{spec.range.replace('zóna/2',state.essence/2 + ' m').replace('zónán belüli',state.essence + ' m-es zónán belüli').replace(/^zóna$/u,state.essence + ' m-es zóna')}</dd></div>
        <div><dt>Idők</dt><dd>{spec.castTime} / {spec.duration}</dd></div>
      </dl>}
      {spec && <p className="breakdown">Költségbontás · {quote(spell,{},level).ep} Ep alap{spec.ep !== quote(spell,{},level).ep && ' · ' + (spec.ep - quote(spell,{},level).ep > 0 ? '+' : '') + (spec.ep - quote(spell,{},level).ep) + ' Ep a választott paraméterekért'}</p>}
      {!spec && <p role="status">A paraméterek hiányosak vagy kívül esnek a formula korlátain.</p>}
      {practice && <p>Tanulópróba · {practice.progress}/{practice.needed} egymást követő siker · körülmény +{practice.modifier} nehézség</p>}
      {!known && <p role="status">{form === 'academic' ? 'Az akadémikus karakter még nem sajátította el a formulát.' : 'A papság kódexengedélye vagy Elhivatottsága hiányzik.'}</p>}
      {km && form === 'academic' && spec?.ep > state.release && <label className="check"><input type="checkbox" disabled={started} checked={allowOverflow} onChange={e => setAllowOverflow(e.target.checked)}/> KM engedélyezi a túlcsordulást, d100 kötelező</label>}
      {spec && !energy && <p role="status">Kevés a szabad vagy az egyszerre felszabadítható Ep. Túlcsordulás esetén KM-elbírálás szükséges.</p>}
      {form === 'sacred' && !prayer && spec && <p>Ima: 1–3 perc invokáció és {spec.ep*10} szegmens könyörgés. A papság esetleges áldozata KM-döntés.</p>}
      {!self && <details open={false}><summary>Célpontok és mágikus ellenállás</summary>
        {recipients.map((row,i) => <TargetInput key={i} index={i} row={row} change={patch => setTarget(i,patch)}/>)}
        {several && <button onClick={() => setTargets([...recipients,{}])} disabled={recipients.length >= 30}>Célpont hozzáadása</button>}
      </details>}
      <label>Dobás módja<select value={dice} disabled={started} onChange={e => setDice(e.target.value)}>
        <option value="automatic">Automatikus d100</option><option value="manual">Fizikai dobás</option>{km && <option value="decision">Dobás nélküli KM-döntés</option>}
      </select></label>
      {dice === 'manual' && <label>Fizikai dobás eredménye<input type="text" inputMode="numeric" maxLength="3" placeholder="01–99 vagy 00" value={manual} onChange={e => setManual(e.target.value)} /></label>}
      {dice === 'decision' && <><label>KM-döntés<select value={decision} onChange={e => setDecision(e.target.value)}><option value="success">Siker</option><option value="failure">Kudarc</option><option value="pending">Függőben</option></select></label><label>Indoklás<input value={note} onChange={e => setNote(e.target.value)} /></label></>}
      <footer>
        <button onClick={started ? () => submit('interrupt') : close}>{started ? 'Megszakítom' : 'Mégsem'}</button>
        {form === 'sacred' && !prayer ? <button className="primary" disabled={!qualified} onClick={() => submit('pray')}>Ima rögzítése</button>
          : started ? <button className="primary" disabled={!qualified || (dice === 'manual' && !validRoll(rollInput(manual)))} onClick={() => submit('cast')}>Elbírálás</button>
            : <button className="primary" disabled={!qualified} onClick={() => setStarted(true)}>Varázslás indítása</button>}
      </footer>
    </div>
  </dialog>;
}

function Result({ entry, compact = false }) {
  const spell = formulas.find(item => item.id === entry.spellId);
  const result = entry.override?.result ?? entry.result;
  return <section className={`result ${result}`} aria-label="Varázslási eredmény">
    <h3>{labels[result]}</h3>
    <div><strong>{spell?.name}</strong><p>{entry.ep} Ep felhasználva · Célszám {entry.target}%
      {entry.rolled != null && ' · Dobás ' + displayRoll(entry.rolled)}</p>
      {entry.override && <p>KM-felülbírálás · {entry.override.note} (eredetileg: {labels[entry.result]})</p>}
      {entry.note && <p>{entry.note}</p>}
      {succeeded(result) && <><p><strong>Hatóidő:</strong> {entry.duration}</p>
        {!compact && <p>{spell?.effect}</p>}
        {entry.outcome.map((item,i) => <p key={i}>{item.name} · {labels[item.outcome]}{item.remaining != null && ' · Pajzs: ' + item.remaining}{item.residualPower != null && ' · Maradó Erő: ' + item.residualPower + ' (a hatás mértékéről a KM dönt)'}{item.note && ' · ' + item.note}</p>)}
      </>}
      {['failure','critical-failure','interrupted'].includes(result) && <p>A varázslat nem jött létre. A befektetett esszencia kiáramlott.</p>}
      {result === 'critical-failure' && <p>Sorsdobás szükséges. A spontán mágia, kiégés vagy balsors következményét a KM állapítja meg.</p>}
      {result === entry.result && result !== 'critical-failure' && backlash(entry) && <p>Visszahatás következik be. A spontán hatást a KM állapítja meg.</p>}
      {succeeded(result) && entry.outcome.some(item => item.outcome === 'reflected') && <p>A hatás visszaverődött a varázslóra, aki külön mágikus ellenállásra jogosult.</p>}
      {entry.overflow && <p>Túlcsordulás · {entry.ep*2} Fp csökkenés, lassabb feltöltődés és koncentrációzavar. Rontáskor Sorsdobás szükséges.</p>}
      {result === 'critical-success' && <p>A kedvező különleges hatásról a KM dönt.</p>}
    </div>
  </section>;
}

function Grimoire({ state, update, km, setKm, tab, selected }) {
  const [note,setNote] = useState('');
  const [decision,setDecision] = useState('success');
  const [review,setReview] = useState('');
  const [targetNote,setTargetNote] = useState('');
  const [targetDecision,setTargetDecision] = useState('affected');
  const [targetReview,setTargetReview] = useState('');
  const [needed,setNeeded] = useState(3);
  const [modifier,setModifier] = useState(0);
  return <section className="parchment grimoire" aria-label="Varázskönyv és KM-panel">
    <h2>{tab === 'km' ? 'Kalandmester' : 'Varázskönyv'}</h2>
    {tab === 'km' ? <>
      <label className="check"><input type="checkbox" checked={km} onChange={e => setKm(e.target.checked)} /> Helyi KM-mód</label>
      {km && <>
        <div className="settings">
          <label>Szakrális papság<input value={state.patron} onChange={e => update(old => ({...old,patron:e.target.value}))} /></label>
          <label className="check"><input type="checkbox" checked={state.sacredAllowed} onChange={e => update(old => ({...old,sacredAllowed:e.target.checked}))}/> A papságnak engedélyezett a Kígyókő</label>
          <label>Rend szerinti célszám-módosító<input type="number" min="-100" max="100" value={state.specialization} onChange={e => update(old => ({...old,specialization:Number(e.target.value)}))} /></label>
          <p>A rendi módosító értékét a KM csak a választott rend szabályai alapján adja meg.</p>
        </div>
        <button onClick={() => update(old => ({...old,known:old.known.includes(selected.id) ? old.known.filter(id => id !== selected.id) : [...old.known,selected.id]}))}>
          {selected.name} · {state.known.includes(selected.id) ? 'Elsajátítás visszavonása' : 'Elsajátítás igazolása'}
        </button>
        <p>Az elsajátítás igazolása KM-döntés. Az alapkönyvben a gyakorlás 2–10 egymást követő sikerrel zárul.</p>
        {!state.known.includes(selected.id) && <details>
          <summary>Gyakorlás beállítása · {selected.name}</summary>
          <label>Szükséges egymást követő sikerek<input type="number" min="2" max="10" value={needed} onChange={e => setNeeded(Number(e.target.value))}/></label>
          <label>Körülmény módosító (nyugodt 0, fogadó +1)<input type="number" min="0" max="11" value={modifier} onChange={e => setModifier(Number(e.target.value))}/></label>
          <button disabled={!Number.isInteger(needed) || needed < 2 || needed > 10 || !Number.isInteger(modifier) || modifier < 0 || modifier > 11}
            onClick={() => update(old => ({...old,learning:{...old.learning,[selected.id]:{needed,modifier,progress:0}}}))}>Gyakorlás engedélyezése</button>
          {state.learning?.[selected.id] && <p>Rögzített gyakorlás · {state.learning[selected.id].progress}/{state.learning[selected.id].needed}</p>}
        </details>}
        <button onClick={() => update(old => ({...old,ep:initial().ep}))}>Tesztkarakter Ep-keretének visszaállítása</button>
        <h3>Próbák felülbírálása</h3>
        <label>Varázslás<select value={review} onChange={e => setReview(e.target.value)}>
          <option value="">Válassz a naplóból</option>
          {state.log.map((row,i) => <option key={row.id} value={row.id}>{state.log.length-i}. {formulas.find(spell => spell.id === row.spellId)?.name} · {labels[row.result]}</option>)}
        </select></label>
        <label>Végleges eredmény<select value={decision} onChange={e => setDecision(e.target.value)}>
          <option value="success">Siker</option><option value="failure">Kudarc</option>
        </select></label>
        <label>Elbírálás és következmény<input value={note} onChange={e => setNote(e.target.value)} /></label>
        <button disabled={!review || !note.trim()} onClick={() => {
          update(old => ({...old,log:old.log.map(row => row.id === review ? {...row,
            outcome:decision === 'success' && !succeeded(row.result) && !row.outcome.length ? [{name:'Célpont',outcome:'pending'}] : row.outcome,
            override:{result:decision,note}} : row)}));
          setNote('');
        }}>Felülbírálás rögzítése</button>
        <h3>Célpont elbírálása</h3>
        <label>Célpont<select value={targetReview} onChange={e => setTargetReview(e.target.value)}>
          <option value="">Válassz a naplóból</option>
          {state.log.flatMap((row,n) => row.outcome.map((item,i) => <option key={row.id + i} value={row.id + ':' + i}>{state.log.length-n}. {item.name} · {labels[item.outcome]}</option>))}
        </select></label>
        <label>Hatás<select value={targetDecision} onChange={e => setTargetDecision(e.target.value)}><option value="affected">A hatás érvényesül</option><option value="resisted">Kivédte</option><option value="immune">Nem fogékony</option></select></label>
        <label>Következmény<input value={targetNote} onChange={e => setTargetNote(e.target.value)}/></label>
        <button disabled={!targetReview || !targetNote.trim()} onClick={() => {
          const [id,index] = targetReview.split(':');
          update(old => ({...old,log:old.log.map(row => row.id === id ? {...row,outcome:row.outcome.map((item,i) => i === Number(index) ? {name:item.name,outcome:targetDecision,note:targetNote} : item)} : row)}));
          setTargetNote('');
        }}>Célpont elbírálásának mentése</button>
      </>}
    </> : <>
      <details open><summary>Elsajátított formulák · {state.known.length}</summary><ul>{formulas.filter(spell => state.known.includes(spell.id)).map(spell => <li key={spell.id}>{spell.name}</li>)}</ul></details>
      <details open><summary>Kikért szakrális formulák · {state.prayers.length}</summary>
        {!state.prayers.length && <p>Nincs függő ima.</p>}
        {state.prayers.map(row => <p key={row.id}>{formulas.find(spell => spell.id === row.spellId)?.name} · {row.ep} Ep</p>)}
      </details>
      <h3>Varázslási napló · {state.log.length}</h3>
      {!state.log.length && <p>A napló még üres.</p>}
      <div className="history">{state.log.map(row => <Result key={row.id} entry={row} compact />)}</div>
    </>}
  </section>;
}

function App() {
  const [state,setState] = useState(read);
  const [selected,select] = useState(formulas[0]);
  const [query,setQuery] = useState('');
  const [kind,setKind] = useState('');
  const [knownOnly,setKnownOnly] = useState(false);
  const [form,setForm] = useState('academic');
  const [tab,setTab] = useState('spells');
  const [km,setKm] = useState(false);
  const [casting,setCasting] = useState(false);
  const [result,setResult] = useState('');
  const [status,setStatus] = useState('');
  const filtered = formulas.filter(spell => normalize(spell.name).includes(normalize(query)) &&
    (!kind || spell.type === kind) && (!knownOnly || state.known.includes(spell.id)));
  const active = state.log.find(row => row.id === result);
  React.useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify({version:1,state})); }
    catch { /* The explicit save control reports storage errors. */ }
  },[state]);
  function save() {
    try {
      localStorage.setItem(snapshotKey,JSON.stringify({version:1,state}));
      setStatus('Mentve ezen az eszközön.');
    } catch { setStatus('A helyi mentés nem érhető el.'); }
  }
  return <main>
    <header className="masthead">
      <div className="crest"><img src={artImages['./art/serpent.webp']} alt=""/></div>
      <div className="heading"><p>KÁOSZ · Mágia</p><h1>Kígyókő kódex</h1><span>Tudati, érzelmi és érzékszervi mágia</span></div>
      <Resources state={state}/>
    </header>
    <nav aria-label="Kódex">
      {[['spells','Varázslatok',Sparkles],['book','Varázskönyv',BookOpen],['km','KM-panel',Shield]].map(([key,name,Icon]) =>
        <button key={key} aria-current={tab === key ? 'page' : undefined} onClick={() => setTab(key)}><Icon size={19}/>{name}</button>)}
    </nav>
    {tab === 'spells' ? <>
      <div className="toolbar">
        <label className="search"><Search size={20}/><input aria-label="Keresés a varázslatok között" placeholder="Keresés a varázslatok között…" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <label className="filter"><Filter size={17}/><select aria-label="Varázslat típusa" value={kind} onChange={e => setKind(e.target.value)}>
          <option value="">Minden típus</option>{Array.from(new Set(formulas.map(spell => spell.type))).map(type => <option key={type}>{type}</option>)}
        </select></label>
        <label className="check"><input type="checkbox" checked={knownOnly} onChange={e => setKnownOnly(e.target.checked)}/> Elsajátított</label>
        <select aria-label="Mágiaforma" value={form} onChange={e => setForm(e.target.value)}><option value="academic">Akadémikus</option><option value="sacred">Szakrális</option></select>
      </div>
      <div className="layout">
        <section className="catalog" aria-label="Varázslatlista">
          <div className="catalog-header"><ScrollText size={19}/><h2>Formulák</h2><span>{filtered.length}</span></div>
          <ul>{filtered.map(spell => <li key={spell.id}>
            <button className={`spell-item ${spell.tone}`} aria-pressed={selected.id === spell.id} onClick={() => {
              select(spell); setResult('');
              if (window.innerWidth < 720) requestAnimationFrame(() => document.querySelector('#spell-detail')?.scrollIntoView({block:'start'}));
            }}>
              <Art spell={spell}/><span><strong>{spell.name}</strong><small>{state.known.includes(spell.id) ? 'Elsajátított' : 'Nem elsajátított'}{spell.type !== 'önmagára ható' && ' · ME'}</small></span>
            </button>
          </li>)}</ul>
          {!filtered.length && <p className="empty">Nincs találat.</p>}
        </section>
        <section className="content">
          <SpellDetail spell={selected} state={state} form={form} open={() => setCasting(true)}/>
          {active && <div className="latest"><Result entry={active}/></div>}
        </section>
      </div>
    </> : <Grimoire state={state} update={setState} km={km} setKm={setKm} tab={tab} selected={selected}/>}
    <footer className="global-footer"><span>Helyi tesztkarakter · KÁOSZ alapkönyv, 231–235. o.</span><div>
      <button onClick={save}>Mentés</button><button onClick={() => {const saved = read(snapshotKey); if (saved) {setState(saved);setResult('');} setStatus(saved ? 'A helyi mentés betöltve.' : 'Nincs visszatölthető külön mentés.');}}>Visszatöltés</button>
    </div><span role="status">{status}</span></footer>
    {casting && <div className="overlay"><Casting state={state} setState={setState} spell={selected} form={form} km={km}
      close={() => setCasting(false)} report={id => {
        setResult(id);
        requestAnimationFrame(() => document.querySelector('.latest')?.scrollIntoView({block:'nearest'}));
      }}/></div>}
  </main>;
}

createRoot(document.getElementById('kigyoko')).render(<App/>);
