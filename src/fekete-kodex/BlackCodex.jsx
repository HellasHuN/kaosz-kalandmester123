import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronDown, CircleHelp, Dices, Flame, Search, Shield, Skull, Sparkles, Swords, X } from 'lucide-react';
import { byId, formulas, groups, searchText, slug } from './catalog.js';
import { epLabel, freshCharacter, knownSpell, releaseLimit, settle, targetNumber } from './rules.js';
import { exportCharacter, loadCharacter, saveCharacter, validateSave } from './storage.js';
import { readPercentileRoll, rollDie } from '../teszt/dice.js';
import { CastPanel } from './CastPanel.jsx';
import { SpellArt } from './SpellArt.jsx';

const tabs = [['spells', 'Varázslatok', BookOpen], ['book', 'Varázskönyv', Sparkles], ['km', 'KM-panel', Dices], ['rules', 'Szabályok', CircleHelp]];
const fateZone = n => n <= 33 ? 'Jósors' : n <= 67 ? 'Semleges sors' : 'Balsors';
const displayRoll = n => n === null ? 'KM' : n === 100 ? '00' : String(n).padStart(2, '0');

function Result({ entry, close }) {
  return <section role="status" className={`result frame ${entry.success ? 'success' : 'failure'}`}>
    <header><strong>{entry.interrupted ? 'Megszakított varázslás' : entry.success ? '✓ Sikeres varázslás!' : '× Sikertelen varázslás!'}</strong><button className="icon-button" onClick={close} aria-label="Eredmény bezárása"><X size={18} /></button></header>
    <div><b>{entry.name}</b><p>Dobás {displayRoll(entry.roll)} · Célszám {entry.target ?? 'KM'}</p>
      {entry.embeddedRoll !== null && <p>Beépített rontás {displayRoll(entry.embeddedRoll)} / {entry.embeddedTarget}</p>}
      <p>{entry.ep} Ep · {entry.ownFp} saját Fp{entry.externalFp > 0 && ` · ${entry.externalFp} külső Fp`}{entry.overflowFp > 0 && ` · ${entry.overflowFp} Fp túlcsordulás`}</p>
      {entry.success && <p>Erő {entry.power} · Hatóidő {entry.duration}{entry.effect ? ` · ${entry.effect}` : ''}</p>}
      {entry.critical && <p>{entry.critical}{entry.critical === 'Fatális rontás' && ' · Sorsdobás szükséges'}</p>}
      {entry.backlash && <p>Spontán mágikus visszahatás.</p>}
      {entry.success && <p>A célpontra gyakorolt hatást az adatlap feltételei és a mágikus ellenállás szabályai határozzák meg.</p>}
      {entry.success && <details className="result-description"><summary>Hatásleírás</summary><p>{byId.get(entry.key).description}</p></details>}
      {entry.pending && <p>KM-elbírálásra vár.</p>}</div>
  </section>;
}

function Detail({ spell, character, onCast, onBack }) {
  const school = groups[spell.group];
  const standardDifficulty = typeof spell.difficulty === 'number' ? spell.difficulty : null;
  const target = standardDifficulty ? targetNumber(character.path === 'sacred' ? character.devotion : character.academicLevel, standardDifficulty) : null;
  return <article className="detail parchment" style={{ '--school': school.color }}>
    <button className="mobile-back metal-button" onClick={onBack}>← Varázslatlista</button>
    <div className="detail-top">
      <div className="portrait"><SpellArt spell={spell} /></div>
      <div className="formula-head">
        <span className="school-label">{school.emblem} {school.name}</span>
        <h2>{spell.name}</h2><div className="engraved" />
        <dl className="at-a-glance">
          <div><dt><Dices />Feladat nehézsége</dt><dd>{spell.difficulty}</dd></div>
          <div><dt><Sparkles />Létrehozási esély</dt><dd>{target === null ? 'Paraméterfüggő' : `${target} %`}</dd></div>
          <div><dt><Flame />Esszenciaigény</dt><dd>{epLabel(spell.ep)} Ep</dd></div>
          <div><dt><Swords />Fizikumpont-igény</dt><dd>{spell.fp} Fp</dd></div>
        </dl>
      </div>
    </div>
    <div className="detail-actions"><span>Alapkönyv · {spell.page}. oldal</span>
      <button className="primary" onClick={onCast} disabled={!knownSpell(character, spell) || (spell.evilPrayer && character.path !== 'sacred')}><Flame size={20} /> Elvarázsol</button></div>
    <h3>A formula</h3>
    <p className="description">{spell.description}</p>
    <dl className="facts">
      {[['Típus', spell.type], ['Erő', spell.power], ['Hatótávolság', spell.range], ['Komponensek', spell.components],
        ['Elmondási idő', spell.castTime], ['Hatóidő', spell.duration], ['Külön feltétel', spell.requiredSkill ?? spell.note]].filter(([, value]) => value != null).map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </article>;
}

function Journal({ character, update, km, focusSpell }) {
  const [notes, setNotes] = useState({});
  const [fate, setFate] = useState({});
  const entries = km ? character.log.filter(entry => entry.pending || (character.km && !entry.kmNote)) : character.log;
  return <section className="parchment journal">
    <h2>{km ? 'Kalandmesteri elbírálás' : 'Varázskönyv'}</h2>
    {!km && <>
      <h3>{character.path === 'sacred' ? 'Imában kért formulák' : 'Elsajátított formulák'}</h3>
      <div className="known-grid">{(character.path === 'sacred' ? character.prepared.map(item => item.key) : character.known).map((key, index) =>
        <button className="metal-button" key={`${key}-${index}`} onClick={() => focusSpell(byId.get(key))}>{byId.get(key).name}</button>)}</div>
      {character.path === 'sacred' && (character.prepared.length === 0 ? <p>Nincs imában kért formula.</p> :
        <button className="metal-button" onClick={() => update(old => ({ ...old, prepared: [] }))}>Kért formulák törlése az emlékezetből</button>)}
    </>}
    <h3>{km ? 'Függőben lévő ügyek és felülbírálás' : 'Varázslási napló'}</h3>
    {entries.length === 0 && <p>{km ? 'Nincs függőben lévő elbírálás.' : 'A napló még üres.'}</p>}
    {entries.map(entry => <article className="journal-entry" key={entry.id}>
      <b>{entry.name} · {entry.interrupted ? 'megszakítva' : entry.success ? 'siker' : 'kudarc'}</b>
      <p>{displayRoll(entry.roll)} / {entry.target ?? 'KM'} · {entry.ep} Ep · {entry.ownFp} saját Fp · {entry.externalFp} külső Fp</p>
      <p>{[entry.critical, entry.backlash && 'Visszahatás', entry.pending && 'KM-döntésre vár', entry.fateRoll && `Sorsdobás ${displayRoll(entry.fateRoll)} · ${fateZone(entry.fateRoll)}`, entry.kmNote].filter(Boolean).join(' · ')}</p>
      {km && character.km && <form className="km-review" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const fateRoll = fate[entry.id] ? readPercentileRoll(fate[entry.id]) : null;
        if (Number.isNaN(fateRoll)) return;
        update(old => ({ ...old, log: old.log.map(item => item.id === entry.id ? {
          ...item, fateRoll, initialSuccess: item.success, pending: false, kmNote: notes[entry.id], success: form.get('decision') === '' ? item.success : form.get('decision') === 'success',
        } : item) }));
      }}>
        {entry.critical === 'Fatális rontás' && <div className="fate-actions">
          <label>Sorsdobás (01–99, 00)<input required pattern="(?:0?[1-9]|[1-9][0-9]|100|00)" inputMode="numeric" maxLength={3} value={fate[entry.id] ?? ''} onChange={event => setFate(old => ({ ...old, [entry.id]: event.target.value }))} /></label>
          <button className="metal-button" type="button" onClick={() => setFate(old => ({ ...old, [entry.id]: displayRoll(rollDie(100)) }))}>Sorsdobás</button>
          {fate[entry.id] && Number.isFinite(readPercentileRoll(fate[entry.id])) && <b>{fateZone(readPercentileRoll(fate[entry.id]))}</b>}
        </div>}
        <label>KM-döntés <select name="decision"><option value="">Eredmény jóváhagyása</option><option value="success">Sikerre módosítás</option><option value="failure">Kudarcra módosítás</option></select></label>
        <label>Indoklás és következmény <input required value={notes[entry.id] ?? ''} onChange={event => setNotes(old => ({ ...old, [entry.id]: event.target.value }))} /></label>
        <button className="primary">Elbírálás mentése</button></form>}
    </article>)}
  </section>;
}

function Rules({ character, update, onImport, onExport }) {
  const nums = [['academicLevel', 'Akadémikus mágiahasználat'], ['devotion', 'Elhivatottság'], ['release', 'Esszencia-felszabadítás'], ['diabolika', 'Diabolika']];
  return <section className="parchment journal settings">
    <h2>Tesztkarakter és szabályok</h2>
    <label className="form-field">Mágiaút<select value={character.path} onChange={event => update(old => ({ ...old, path: event.target.value }))}>
      <option value="academic">Akadémikus</option><option value="sacred">Szakrális · Yvorl</option></select></label>
    <label className="check"><input type="checkbox" checked={character.km} onChange={event => update(old => ({ ...old, km: event.target.checked }))} />Helyi KM szerepkör</label>
    <label className="check"><input type="checkbox" checked={character.enabled} onChange={event => update(old => ({ ...old, enabled: event.target.checked }))} />Fekete kódex használata engedélyezett</label>
    {nums.map(([key, label]) => <label className="form-field" key={key}>{label}<input type="number" min="0" max="10" value={character[key]} onChange={event => {
      const value = Number(event.target.value);
      if (Number.isInteger(value) && value >= 0 && value <= 10) update(old => ({ ...old, [key]: value }));
    }} /></label>)}
    <details><summary>Akadémikus varázslatismeret</summary>
      <p>Az elsajátításhoz 2–10 egymást követő sikeres létrehozás kell. A szükséges sikerek számát a KM a formula és a mágus tudása alapján állapítja meg. Csendes környezetben az alapnehézség érvényes, egy fogadó szobájában +1, zajosabb helyen a KM ennél többet is megállapíthat. A tanulás közben elrontott próbák spontán visszahatást okoznak.</p>
      <p>Az ismert, preferált és tiltott kódexeket a karakter rendje határozza meg. Az alábbi listában a már elsajátított formulák rögzíthetők.</p>
      <div className="known-grid">{formulas.filter(spell => !spell.evilPrayer).map(spell => <label className="check" key={spell.id}><input type="checkbox" checked={character.known.includes(slug(spell))} onChange={event =>
        update(old => ({ ...old, known: event.target.checked ? [...old.known, slug(spell)] : old.known.filter(key => key !== slug(spell)) }))} />{spell.name}</label>)}</div>
    </details>
    <h3>Forráshelyek</h3>
    <ul><li>Smaragd Tábla · 152. oldal</li><li>Akadémikus és szakrális mágia · 153–157. oldal</li><li>Létrehozás, ellenállás, túlcsordulás és visszahatás · 159–165. oldal</li><li>Fekete kódex, Fp-forrás és formulák · 213–228. oldal</li></ul>
    <div className="settings-actions"><button className="metal-button" onClick={onExport}>Mentés exportálása</button>
      <label className="metal-button file-button">Mentés betöltése<input type="file" accept=".json,application/json" onChange={onImport} /></label>
      <button className="metal-button" onClick={() => update(() => freshCharacter())}>Tesztkarakter visszaállítása</button></div>
  </section>;
}

export function BlackCodex() {
  const [character, setCharacter] = useState(loadCharacter);
  const [tab, setTab] = useState('spells');
  const [group, setGroup] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(formulas[0]);
  const [mobileDetail, setMobileDetail] = useState(false);
  const [casting, setCasting] = useState(null);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState('');
  const current = useRef(character);
  const list = formulas.filter(spell => (!group || spell.group === group) && searchText(spell.name).includes(searchText(query.trim())) &&
    (!status || knownSpell(character, spell) === (status === 'known')));
  const active = list.includes(selected) ? selected : list[0];

  useEffect(() => {
    try { saveCharacter(character); } catch { setMessage('A böngésző nem engedélyezi a helyi mentést.'); }
  }, [character]);

  function update(fn) {
    const revised = fn(current.current);
    if (!revised) return false;
    current.current = revised;
    setCharacter(revised);
    return true;
  }

  function focusSpell(spell) {
    setQuery('');
    setGroup('');
    setStatus('');
    setSelected(spell);
    setTab('spells');
    setMobileDetail(true);
  }

  function cast(spell, cost, input) {
    const updated = settle(current.current, spell, cost, input);
    if (!updated) return;
    update(() => updated);
    setResult(updated.log[0]);
    setCasting(null);
  }

  function prepare(spell, cost, options) {
    const currentCharacter = current.current;
    const total = currentCharacter.prepared.reduce((sum, item) => sum + item.ep, 0) + cost.ep;
    if (total > currentCharacter.ep) throw new Error('A kért formulák összesített költsége meghaladja az aktuális Ep-t.');
    update(old => ({ ...old, prepared: [...old.prepared, { key: slug(spell), ep: cost.ep, options }] }));
  }

  async function importSave(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const restored = validateSave(JSON.parse(await file.text()));
      update(() => restored);
      setResult(null);
      setMessage('Mentés betöltve.');
    } catch { setMessage('A mentést nem lehet betölteni.'); }
    event.target.value = '';
  }

  return <main className="codex-shell">
    <header className="masthead frame">
      <div className="brand"><span className="crest"><Skull strokeWidth={1.4} /></span><div><span className="brand-label">KÁOSZ · WORLUK</span><h1>Fekete kódex</h1></div></div>
      <div className="resources" aria-label="Karakter erőforrásai">
        <div><Flame /><span>Aktív Ep</span><b>{character.ep}<small> / {character.maxEp}</small></b></div>
        <div><Sparkles /><span>Felszabadítható Ep</span><b>{Math.min(character.ep, releaseLimit(character))}</b></div>
        <div><Flame /><span>Szabad Ep</span><b>{Math.max(0, character.ep - (character.path === 'sacred' ? character.prepared.reduce((sum, item) => sum + item.ep, 0) : 0))}</b></div>
        <div><Shield /><span>Esszenciapajzs</span><b>{character.shield}</b></div>
        <div><Swords /><span>Fizikumpont</span><b>{character.fp}<small> / {character.maxFp}</small></b></div>
      </div>
    </header>
    <nav className="tabs" aria-label="Kódex nézetek">
      {tabs.map(([key, label, Icon]) => <button key={key} className={`frame ${tab === key ? 'active' : ''}`} aria-current={tab === key ? 'page' : undefined} onClick={() => setTab(key)}><Icon size={22} strokeWidth={1.5} />{label}</button>)}
    </nav>
    {message && <p className="status" role="status">{message}<button className="icon-button" aria-label="Üzenet bezárása" onClick={() => setMessage('')}>×</button></p>}
    {tab === 'spells' ? <div className={`catalog ${mobileDetail ? 'show-detail' : ''}`}>
      <div className="toolbar frame">
        <label className="select-wrap"><span className="sr-only">Varázslatcsoport</span><select value={group} onChange={event => { setGroup(event.target.value); setMobileDetail(false); }}>
          <option value="">Összes varázslat</option>{Object.entries(groups).map(([key, item]) => <option key={key} value={key}>{item.name}</option>)}</select><ChevronDown /></label>
        <label className="search"><Search size={19} /><span className="sr-only">Keresés név szerint</span><input value={query} onChange={event => { setQuery(event.target.value); setMobileDetail(false); }} placeholder="Keresés a varázslatok között…" /></label>
        <label className="select-wrap"><span className="sr-only">Ismereti szűrő</span><select value={status} onChange={event => { setStatus(event.target.value); setMobileDetail(false); }}>
          <option value="">Minden formula</option><option value="known">Ismert</option><option value="unknown">Nem ismert</option></select><ChevronDown /></label>
      </div>
      <div className="catalog-grid">
        <aside className="spell-index frame" aria-label="Varázslatlista">
          <header><h2>Varázslatlista</h2><span>{list.length} formula</span></header>
          <div className="spell-list">
            {list.map(spell => <button key={spell.id} className={`spell-row ${active?.id === spell.id ? 'selected' : ''} ${knownSpell(character, spell) ? '' : 'unknown'}`}
              style={{ '--school': groups[spell.group].color }} aria-pressed={active?.id === spell.id} onClick={() => { setSelected(spell); setMobileDetail(true); }}>
              <SpellArt spell={spell} /><span><b>{spell.name}</b><small>{groups[spell.group].name}{!knownSpell(character, spell) ? ' · Nem ismert' : ''}</small></span>
              {(spell.requiredSkill || spell.evilPrayer || typeof spell.fp !== 'number') && <span className="condition" title="Külön feltétel vagy változó költség">✧</span>}
            </button>)}
            {list.length === 0 && <p className="empty">A kereséshez nincs találat.</p>}
          </div>
        </aside>
        {active && <Detail spell={active} character={character} onCast={() => setCasting(active)} onBack={() => setMobileDetail(false)} />}
      </div>
    </div> : tab === 'rules' ? <Rules character={character} update={update} onExport={() => exportCharacter(character)} onImport={importSave} /> :
      <Journal character={character} update={update} km={tab === 'km'} focusSpell={focusSpell} />}
    {casting && <CastPanel key={casting.id} spell={casting} character={character} close={() => setCasting(null)} cast={cast} prepare={prepare} />}
    {result && <Result entry={result} close={() => setResult(null)} />}
    <footer className="footer"><span>Fekete kódex</span><span>{character.path === 'academic' ? 'Akadémikus mágia' : 'Szakrális mágia · Yvorl'}{character.km ? ' · KM' : ''}</span></footer>
  </main>;
}
