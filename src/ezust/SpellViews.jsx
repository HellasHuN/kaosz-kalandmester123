import { useEffect, useRef, useState } from 'react';
import { defaults, quote, silverSpells } from './rules.js';

const pictures = import.meta.glob('./art/spell-*.webp', { eager:true, import:'default' });
export const art = spell => pictures[`./art/spell-${silverSpells.indexOf(spell)}.webp`];
export const outcomeLabel = {
  success:'Sikeres varázslás!', failure:'Sikertelen varázslás!',
  'critical-success':'Abszolút siker!', 'critical-failure':'Fatális rontás!',
};
export function Modal({title, close, children}) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return <dialog ref={dialog} onCancel={event => {event.preventDefault(); close();}} aria-labelledby="modal-title">
    <header className="plaque"><h2 id="modal-title">{title}</h2><button onClick={close} aria-label="Bezárás">×</button></header>
    <div className="modal-content">{children}</div>
  </dialog>;
}

export function SpellDetail({spell, state, form, open}) {
  const q = quote(spell, defaults(spell), form, state);
  const rows = [
    ['Nehézség', spell.difficulty], ['Létrehozási esély', `${q.target}%`],
    ['Esszenciaigény', spell.ep.label ?? (spell.ep.kind === 'perUnit' ? `${spell.ep.amount} Ep / ${spell.ep.unit}` : `${spell.ep.amount} Ep`)],
    ['Erő', spell.power], ['Hatótávolság', spell.range], ['Komponensek', spell.components],
    ['Elmondási idő', spell.castTime], ['Hatóidő', spell.bookDuration === 'speciális' && typeof spell.duration === 'function' ? `Speciális · ${q.duration}` : spell.bookDuration],
  ];
  return <article className="parchment detail" id="adatlap">
    <div className="detail-header">
      <img src={art(spell)} alt="" className="portrait" />
      <div><div className="school" data-school={spell.school}>{spell.school}</div><h2>{spell.name}</h2>
        <p className="folio">Alapkönyv · {spell.page}. oldal</p></div>
    </div>
    <p className="effect-description">{spell.details}</p>
    <dl className="stats">{rows.map(([name,value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    {spell.key === 'kesleltetes' && <p>◇ Kapcsolódó formula szükséges.</p>}
    <footer><button className="primary" onClick={open}>{q.access.recorded ? '✦ Elvarázsol' : form === 'sacred' ? '✦ Varázslat kikérése' : '✦ Elsajátítás'}</button></footer>
  </article>;
}
export function CastModal({spell, state, update, form, km, close, finish}) {
  const [params,setParams] = useState(() => state.prayers[spell.id]?.params && form === 'sacred' ? state.prayers[spell.id].params : defaults(spell));
  const [mode,setMode] = useState('auto');
  const [roll,setRoll] = useState('');
  const [decision,setDecision] = useState('success');
  const [confirmed,setConfirmed] = useState(false);
  const [error,setError] = useState('');
  const q = quote(spell,params,form,state);
  const linked = silverSpells.find(item => item.id === params.linked);
  const learning = !q.access.recorded && form === 'academic';
  return <Modal title={`Varázslás · ${spell.name}`} close={close}>
    <form onSubmit={event => {
      event.preventDefault();
      const result = finish({params, confirmed, decision, roll:mode === 'auto' ? 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 100 : mode === 'none' ? null : roll === '00' ? 100 : Number(roll)});
      if (!result) setError('Ellenőrizd a feltételeket, a kikért Ep-t, a szabad Ep-t és az aktív Késleltetést.');
    }}>
      <fieldset className="rolls"><legend>Kérsz kockadobást?</legend>
        {[['auto','Igen, automatikus'],['manual','Igen, kézi'],['none','Nem · KM']].map(([id,label]) =>
          <label key={id}><input type="radio" name="rollMode" checked={mode === id} onChange={() => setMode(id)} disabled={id === 'none' && !km} /> {label}</label>)}
      </fieldset>
      {mode === 'manual' && <label>Kézi d100 eredmény<input required inputMode="numeric" pattern="00|0?[1-9]|[1-9][0-9]|100" value={roll} onChange={e => setRoll(e.target.value)} /></label>}
      {mode === 'none' && <label>KM döntése<select value={decision} onChange={e=>setDecision(e.target.value)}><option value="success">Siker</option><option value="failure">Kudarc</option></select></label>}
      <h3>Varázslat beállításai</h3>
      <div className="fields">{spell.fields.map(field => {
        const options = field.options?.map(value => [value,value]) ?? (field.key === 'linked' ? silverSpells.filter(s => s.id !== spell.id && quote(s,defaults(s),form,state).access.recorded).map(s => [s.id,s.name]) : null);
        const change = e => setParams({...params, [field.key]: options || field.text ? e.target.value : e.target.value === '' ? '' : Number(e.target.value)});
        return <label key={field.key}>{field.label}{options
          ? <select aria-label={field.label} value={params[field.key]} onChange={change} required>{!options.some(([value])=>value===params[field.key]) && <option value="">Válassz formulát</option>}{options.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          : field.text ? <input aria-label={field.label} required maxLength={100} value={params[field.key]} onChange={change} />
          : <input aria-label={field.label} required type="number" min={field.min} max={typeof field.max === 'function' ? field.max(q.level) : field.max} step={field.step} value={params[field.key]} onChange={change} />}</label>;
      })}</div>
      {linked && <p>{linked.name} · eredeti aktiválás: az elmondása után. Módosított aktiválás: +{50 * params.units} szegmens. Hatótáv és hatóidő változatlan.</p>}
      <div className="cost"><strong>{q.ep ?? '–'} Ep</strong><div>Formula: {q.ep ?? '–'} Ep<br />Nehézség: {q.difficulty} · Célszám: {q.target}<br />Időtartam: {q.duration}</div></div>
      <p>{q.componentFree ? 'Szakosodással komponensmentes (TESZT 1.0).' : `Komponensek: ${spell.components}.`}</p>
      {!q.access.recorded && <p>{form === 'sacred' ? `Ima: 1–3 perc invokáció és ${10 * (q.ep ?? 0)} szegmens könyörgés; a papság előírásai szerint.` : 'A KM rögzítheti az elvégzett elsajátítást. A szabálykönyv szerint 2–10 egymást követő siker kell; a KM a környezet és a nehézség alapján határozza meg a küszöböt. Tanulás közbeni rontás visszahatással jár.'}</p>}
      <label className="confirmation"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} /> {learning ? 'A KM igazolja a szükséges egymást követő sikereket.' : 'A helyzeti feltételek és komponensek teljesülnek.'}</label>
      {error && <p role="alert">{error}</p>}
      <footer><button type="button" onClick={close}>Mégsem</button><button className="primary" disabled={!q.access.allowed || q.ep == null || !q.access.recorded && form === 'academic' && !km}>
        {q.access.recorded ? 'Varázslás indítása' : form === 'sacred' ? 'Kikérés rögzítése' : 'Elsajátítás rögzítése'}</button></footer>
      {form === 'sacred' && state.prayers[spell.id] && <button type="button" onClick={() => {
        const prayers = {...state.prayers};
        delete prayers[spell.id];
        update({...state, prayers});
        close();
      }}>Kikérés elengedése</button>}
    </form>
  </Modal>;
}
export function Result({entry, close}) {
  const success = entry.outcome.endsWith('success');
  return <Modal title={outcomeLabel[entry.outcome]} close={close}>
    <article className={`result ${success ? 'success' : 'failure'}`}>
      <span className="result-icon">{success ? '✓' : '×'}</span><h3>{entry.name}</h3>
      <p>{entry.effect}</p><p><b>Felhasznált esszencia</b> {entry.ep} Ep</p>
      <p><b>Dobás</b> {entry.roll === 100 ? '00' : entry.roll ?? 'KM'} · <b>Célszám</b> {entry.target}</p>
      {success && <p><b>Hatóidő</b> {entry.duration} · <b>Erő</b> {entry.power}</p>}
      {success && entry.parameters?.length > 0 && <p>{entry.parameters.map(([name,value])=>`${name}: ${value}`).join(' · ')}</p>}
      {entry.delayedBy && <p>Aktiválás késleltetve {entry.delayedBy} szegmenssel.</p>}
      {success && <p>A közvetlen célpont Esszenciapajzs-próbája külön történik, ha alkalmazható. Sikeres védekezésnél a varázslat Ereje terheli a pajzsot. A részleges védelem hatását a KM állapítja meg.</p>}
      {entry.pending && <p>KM-elbírálásra vár.</p>}
    </article>
    <footer><button className="primary" onClick={close}>Vissza a kódexhez</button></footer>
  </Modal>;
}
