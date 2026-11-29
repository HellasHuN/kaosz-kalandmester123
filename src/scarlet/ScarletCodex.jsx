import { useState } from "react";
import { BookOpen, BookOpenText, Check, Flame, ScrollText, Search, Shield, SlidersHorizontal } from "lucide-react";
import { Casting, Result, labels } from "./Casting.jsx";
import { adjudicate, catalog, cast, check, createSession, fateEffects, requestPrayer, resources } from "./rules.js";

const storageKey = "kaosz.scarlet.offline.v1";
const imageFor = spell => `${import.meta.env.BASE_URL}magic-scarlet/${spell.slug}.webp`;
const fold = text => text.toLocaleLowerCase("hu").normalize("NFD").replace(/\p{M}/gu, "");
const spellTypes = [...new Set(catalog.map(spell => spell.type))].sort((a, b) => a.localeCompare(b, "hu"));

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey));
    const baseline = createSession();
    if (raw && Number.isSafeInteger(raw.active) && raw.active >= 0 && raw.active <= resources(baseline).activeEp &&
      Array.isArray(raw.known) && Array.isArray(raw.prayers) && Array.isArray(raw.log)) {
      return {...baseline, ...raw, character: baseline.character};
    }
  } catch {
    // Start a fresh local session if the saved data cannot be read.
  }
  return createSession();
}

function Detail({spell, form, state, km, open}) {
  const {price, target, limits} = check(state, spell, {}, {form});
  const known = state.known.includes(spell.id);
  const cost = spell.ep.label ?? (spell.ep.unit ? `${spell.ep.amount} Ep / ${spell.ep.unit}` : `${price.ep} Ep`);
  return <article className="paper spell-detail" id="spell-detail" aria-labelledby="spell-name">
    <div className="detail-intro"><div className="portrait"><img src={imageFor(spell)} alt="" /></div>
      <div><span className="spell-type">{spell.type} · {spell.page}. oldal</span><h2 id="spell-name">{spell.name}</h2><p>{spell.effect}</p></div>
    </div>
    <dl className="spell-facts">
      {[["Nehézség", spell.difficulty], ["Létrehozási esély (alap)", target == null ? "—" : `${target} %`],
        ["Esszenciaigény", cost], ["Erő", spell.power], ["Hatótávolság", spell.range.startsWith("zóna") ? `${spell.range} (${spell.range === "zóna/2" ? limits.zoneM / 2 : limits.zoneM} m)` : spell.range],
        ["Komponensek", spell.components], ["Elmondási idő", spell.castTime], ["Hatóidő", spell.duration]].map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <p className="detail-note">{form === "sacred" ? "Szakrális használathoz kikért ima szükséges. A célszám alapja az Elhivatottság." :
      known ? "Elsajátított formula." : "Elsajátítás: 2–10 egymást követő siker, a körülményeket és a sikerek számát a KM állapítja meg."}
      {form === "academic" && state.specialization && spell.components.endsWith("anyagi (lángnyelv)") &&
        " Az egyetlen őselemi kódexet ismerő mágusnak a szokásos lángnyelv nem szükséges."}</p>
    {spell.errata && <p className="detail-note">Az első kiadás Erratájának pontosítása alkalmazva.</p>}
    <details className="resistance"><summary>Mágikus ellenállás</summary>
      <p>A közvetlen és közvetett hatás célpontja Esszenciapajzs-próbára jogosult. Siker esetén a varázslat Ereje csökkenti a pajzsot. A 01 visszatükrözheti a hatást. Áttételes célpontnál (például Sárkánylehelet) nincs pajzspróba. A tényleges célponti következményeket a KM állapítja meg.</p>
    </details>
    <footer>
      {form === "academic" && !known ? <button className="hot" onClick={() => open(true)} disabled={!km}>Tanulási próba</button>
        : <button className="hot" onClick={() => open(false)}><Flame size={21}/> Elvarázsol</button>}
    </footer>
  </article>;
}

function Journal({state, km, commit, select}) {
  const [note, setNote] = useState({});
  const [refund, setRefund] = useState({});
  const [fate, setFate] = useState({});
  return <section className="paper journal" aria-labelledby="journal-title">
    <h2 id="journal-title">Varázskönyv és KM-panel</h2>
    <details open><summary>Elsajátított formulák · {state.known.length}</summary>
      <div className="known-grid">{catalog.filter(spell => state.known.includes(spell.id)).map(spell =>
        <button key={spell.id} onClick={() => select(spell.id)}>{spell.name}</button>)}</div></details>
    <details open><summary>Kikért imák · {state.prayers.length}</summary>
      {state.prayers.length === 0 && <p>Nincs lefoglalt ima.</p>}
      {state.prayers.map(prayer => <div className="journal-entry" key={prayer.id}>
        <span>{catalog.find(spell => spell.id === prayer.spellId)?.name} · {prayer.ep} Ep · {prayer.invocation} perc invokáció + {prayer.prayerSegments} szegmens</span>
        <button onClick={() => commit(current => ({...current, prayers: current.prayers.filter(item => item.id !== prayer.id)}))}>Elengedés</button>
      </div>)}</details>
    <details open><summary>Varázslási napló · {state.log.length}</summary>
      {state.log.length === 0 && <p>Még nincs rögzített varázslás.</p>}
      {[...state.log].reverse().map(entry => <article className="journal-entry" key={entry.id}>
        <h3>{entry.spellName} · {labels[entry.outcome]}</h3>
        <p>{entry.form === "sacred" ? "Szakrális" : "Akadémikus"} · {entry.spent} Ep · {entry.roll == null ? "KM-döntés" : `${entry.roll === 100 ? "00" : entry.roll} / ${entry.target}`}</p>
        <p>{entry.effect}</p>
        {entry.pending && <p><b>Függőben lévő KM-elbírálás</b></p>}
        {entry.pending && km && <form onSubmit={event => {
          event.preventDefault();
          commit(current => adjudicate(current, entry.id, {km, note: note[entry.id] ?? "", refund: refund[entry.id], fate: fate[entry.id]}));
        }}>
          {entry.fateRequired && <label className="field">Sorsdobás zónája
            <select aria-label="Sorsdobás zónája" required value={fate[entry.id] ?? ""} onChange={event => setFate({...fate, [entry.id]: event.target.value})}>
              <option value="">Válassz zónát</option><option value="good">Jósors</option><option value="neutral">Semleges</option><option value="bad">Balsors</option>
            </select>
          </label>}
          {fate[entry.id] && <p>{fateEffects[fate[entry.id]]}</p>}
          <label className="field">KM-döntés <textarea required value={note[entry.id] ?? ""} onChange={event => setNote({...note, [entry.id]: event.target.value})}/></label>
          {entry.outcome === "critical-success" && <label className="field">Visszatérő Ep <input type="number" min="0" max={entry.spent} value={refund[entry.id] ?? 0} onChange={event => setRefund({...refund, [entry.id]: Number(event.target.value)})}/></label>}
          <button className="hot">Döntés rögzítése</button></form>}
        {entry.fate && <p>{fateEffects[entry.fate]}</p>}
        {entry.ruling && <p><b>KM-döntés:</b> {entry.ruling}{entry.refund ? ` (+${entry.refund} Ep)` : ""}</p>}
      </article>)}</details>
  </section>;
}

export function ScarletCodex() {
  const [state, setState] = useState(load);
  const [screen, setScreen] = useState("spells");
  const [form, setForm] = useState("academic");
  const [km, setKm] = useState(false);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [filter, setFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState("official:tuzgolyo");
  const [castMode, setCastMode] = useState(null);
  const [shown, setShown] = useState(null);
  const [notice, setNotice] = useState("");
  const limits = resources(state);
  const ordered = [catalog.find(item => item.slug === "tuzgolyo"), ...catalog.filter(item => item.slug !== "tuzgolyo")];
  const visible = ordered.filter(spell => fold(spell.name).includes(fold(search.trim())) && (!type || type === spell.type) &&
    (filter === "all" || (form === "academic" ? state.known.includes(spell.id) : state.prayers.some(item => item.spellId === spell.id)) === (filter === "known")));
  const spell = visible.find(item => item.id === selected) ?? visible[0];
  const entry = state.log.find(item => item.id === shown);
  function commit(update) {
    setState(current => update(current));
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      setNotice("A tesztkarakter és a napló mentve.");
    } catch {
      setNotice("A böngésző helyi tárhelye nem elérhető.");
    }
  }
  function select(id, scroll = false) {
    setSelected(id);
    setScreen("spells");
    setShown(null);
    if (scroll && window.matchMedia("(max-width: 700px)").matches) {
      requestAnimationFrame(() => document.getElementById("spell-detail")?.scrollIntoView({block: "start"}));
    }
  }
  return <main className="codex">
    <header className="masthead">
      <div className="brand"><span className="brand-icon"><Flame size={34}/></span><div><p>Tűzmágia</p><h1>Skarlát kódex</h1></div></div>
      <div className="essence" aria-label="A tesztkarakter erőforrásai"><Flame aria-hidden="true" />
        <dl><div><dt>Aktív Ep</dt><dd>{state.active} <small>/ {limits.activeEp}</small></dd></div>
          <div><dt>Felszabadítható Ep</dt><dd>{limits.release}</dd></div><div><dt>Szabad Ep</dt><dd>{limits.free}</dd></div>
          <div><dt>Esszenciapajzs</dt><dd>{state.shield}</dd></div></dl></div>
    </header>
    <nav className="tabs" aria-label="Kódex"><button className={screen === "spells" ? "hot" : ""} aria-pressed={screen === "spells"} onClick={() => setScreen("spells")}><BookOpen/> Varázslatok</button>
      <button className={screen === "book" ? "hot" : ""} aria-pressed={screen === "book"} onClick={() => setScreen("book")}><ScrollText/> Varázskönyv és KM</button>
      <button className={screen === "settings" ? "hot" : ""} aria-pressed={screen === "settings"} onClick={() => setScreen("settings")}><Shield/> Tesztkarakter</button></nav>
    {screen === "spells" && <>
      <div className="toolbar"><label className="search"><Search size={22}/><input aria-label="Varázslat keresése" placeholder="Keresés a varázslatok között…" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <select aria-label="Varázslattípus" value={type} onChange={event => setType(event.target.value)}><option value="">Összes típus</option>
          {spellTypes.map(value => <option value={value} key={value}>{value}</option>)}</select>
        <button aria-label="Ismertségi szűrő" aria-expanded={showFilters} className="icon-button" onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal/></button></div>
      {showFilters && <div className="filter-options"><label>Ismertség <select aria-label="Ismertség" value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="all">Mind</option><option value="known">{form === "academic" ? "Ismert" : "Kikért"}</option><option value="unknown">{form === "academic" ? "Nem ismert" : "Nincs kikérve"}</option></select></label></div>}
      <div className="workspace-grid">
        <section className="spell-list" aria-label="Varázslatlista">
          {visible.map(item => <button key={item.id} className={item.id === spell?.id ? "selected" : ""} aria-pressed={item.id === spell?.id} onClick={() => select(item.id, true)}>
            <img src={imageFor(item)} alt=""/><span>{item.name}<small>{form === "academic" ?
              (state.known.includes(item.id) ? "Ismert" : "Nem ismert") : (state.prayers.some(prayer => prayer.spellId === item.id) ? "Kikért" : "Kérhető")}</small></span>
            {item.id === spell?.id && <Check size={17}/>}
          </button>)}
          {visible.length === 0 && <p>Nincs találat.</p>}
        </section>
        <div className="detail-column">{spell && <Detail spell={spell} form={form} state={state} km={km} open={setCastMode}/>}
          {entry && <Result entry={entry} close={() => setShown(null)}/>}</div>
      </div>
    </>}
    {screen === "book" && <Journal state={state} km={km} commit={commit} select={id => {setSearch(""); setType(""); setFilter("all"); select(id);}}/>}
    {screen === "settings" && <section className="paper settings">
      <h2>{state.character.name} · offline tesztkarakter</h2>
      <p>Akadémikus Mágiahasználat 10 · Mágiaelmélet 10 · Elhivatottság 10 · Esszenciafelszabadítás 10</p>
      <label className="field">Mágiaforma <select aria-label="Mágiaforma" value={form} onChange={event => {setForm(event.target.value); setFilter("all");}}>
        <option value="academic">Akadémikus</option><option value="sacred">Szakrális</option></select></label>
      <label className="confirmation"><input type="checkbox" checked={km} onChange={event => setKm(event.target.checked)}/> KM mód bekapcsolása (helyi teszt)</label>
      <label className="confirmation"><input type="checkbox" checked={state.specialization} onChange={event => {const specialization = event.target.checked; commit(current => ({...current, specialization}));}}/>
        Skarlát az egyetlen ismert őselemi kódex</label>
      <button onClick={() => {commit(current => ({...current, active: limits.activeEp})); setNotice("A tesztkarakter Ep-je feltöltve.");}}>Tesztkarakter Ep feltöltése</button>
    </section>}
    <footer className="bottom"><span><BookOpenText size={20}/> {state.character.name} · {form === "academic" ? "Akadémikus" : "Szakrális"}{km && " · KM"}</span>
      <div><button onClick={save}>Mentés</button><button onClick={() => {setState(load()); setShown(null); setNotice("Helyi állapot betöltve.");}}>Visszatöltés</button></div>
      <span role="status">{notice}</span></footer>
    {castMode !== null && spell && <Casting spell={spell} state={state} form={form} km={km} training={castMode} close={() => setCastMode(null)}
      onPrayer={(inputs, invocation) => {
        const id = crypto.randomUUID();
        commit(current => requestPrayer(current, spell, inputs, id, true, invocation));
        setNotice("A varázslatkérő ima rögzítve.");
        setCastMode(null);
      }}
      onCast={(inputs, action) => {
        const id = crypto.randomUUID();
        const update = current => cast(current, spell, inputs, {...action, id, recordedAt: new Date().toISOString()});
        commit(update);
        setShown(id);
        setCastMode(null);
        requestAnimationFrame(() => document.querySelector(".result")?.scrollIntoView({block: "nearest"}));
      }}/>}
  </main>;
}
