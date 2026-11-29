import { useEffect, useId, useReducer, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Aperture, BookOpen, Check, ChevronRight, CircleHelp, Dice5, Download, Eye, Flame, Gem, Hourglass,
  LibraryBig, Lock, Search, Shield, SlidersHorizontal, Sparkles, Upload, X,
} from "lucide-react";
import { defenseText } from "./catalog.js";
import { readPercentileRoll, rollDie } from "../teszt/dice.js";
import { castingQuote, catalog, eligibility, fields, freeEp, initialState, outcomes, rank, release, responses, restore, targetNumber, transition } from "./rules.js";
import "./style.css";

const storageKey = "kaosz.arany.v1";
const assets = `${import.meta.env.BASE_URL}arany/`;
const normalize = value => value.toLocaleLowerCase("hu").normalize("NFD").replace(/\p{Diacritic}/gu, "");

function Art({ spell, className = "" }) {
  return <img className={`art ${className}`} src={`${assets}${spell.key}.webp`} alt="" />;
}

function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="modal frame" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="modal-title"><Sparkles size={20} /><h2 id={titleId}>{title}</h2>
      <button type="button" className="icon" aria-label="Bezárás" onClick={onClose}><X size={22} /></button></header>
    <div className="modal-body parchment">{children}</div>
  </dialog>;
}

function CastDialog({ spell, state, form, dispatch, onClose }) {
  const [params, setParams] = useState({});
  const [mode, setMode] = useState("auto");
  const [manual, setManual] = useState("");
  const [decision, setDecision] = useState("success");
  const [confirmed, setConfirmed] = useState(false);
  const [started, setStarted] = useState(false);
  const [token] = useState(() => crypto.randomUUID());
  const level = rank(state, form);
  const reservation = form === "sacred" ? state.requests[spell.key] : null;
  const requesting = form === "sacred" && !reservation;
  const cost = reservation?.cost ?? castingQuote(state, spell, form, params);
  const reason = eligibility(state, spell, form, cost, requesting);
  const target = cost && targetNumber(state, form, spell, cost.difficulty);
  const manualRoll = readPercentileRoll(manual);
  function submit(interrupt = false) {
    if (reason || !confirmed) return;
    if (requesting) dispatch({ type: "request", id: spell.key, form, params });
    else dispatch({ type: "cast", id: spell.key, form, params, token,
      ...(interrupt ? { outcome: "interrupted", started: true } : mode === "km" ? { outcome: decision } :
        { roll: mode === "manual" ? manualRoll : rollDie(100) }) });
    onClose();
  }
  return <Modal title={`${requesting ? "Ima" : "Varázslás"} – ${spell.name}`} onClose={() => started ? submit(true) : onClose()}>
    <form onSubmit={event => { event.preventDefault(); if (!requesting && !started) setStarted(true); else submit(); }}>
      <section className="cast-intro"><Art spell={spell} /><div><b>{form === "sacred" ? "Szakrális mágia" : "Akadémikus mágia"}</b>
        <p>{requesting ? "1–3 perc invokáció, majd könyörgés. A kikérés lefoglalja az Ep-t." : spell.conditions}</p></div></section>
      {!requesting && <fieldset disabled={started}>
        <legend><Dice5 size={21} /> Kérsz kockadobást?</legend>
        <div className="choice-row">{[["auto", "Igen · automatikus"], ["manual", "Igen · kézi"], ["km", "Nem · KM"]].map(([id, label]) =>
          <button className={mode === id ? "gold" : ""} type="button" key={id} disabled={id === "km" && !state.km}
            aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}</div>
        {mode === "manual" && <label className="field">Fizikai k100 eredménye (00 = 100)
          <input aria-label="Fizikai k100 eredménye" inputMode="numeric" value={manual} onChange={e => setManual(e.target.value)} required /></label>}
        {mode === "km" && <label className="field">KM-döntés<select value={decision} onChange={e => setDecision(e.target.value)}>
          <option value="success">Siker</option><option value="failure">Kudarc</option></select></label>}
      </fieldset>}
      <fieldset disabled={Boolean(reservation) || started}>
        <legend>Varázslat beállításai</legend>
        <div className="fields">{Object.entries(fields(spell, level, reservation?.cost.params ?? params)).map(([id, field]) => {
          const value = (reservation?.cost.params ?? params)[id] ?? field.initial;
          const change = event => setParams(previous => ({ ...previous, [id]: field.values || field.text || event.target.value === ""
            ? event.target.value : Number(event.target.value) }));
          return <label key={id} className="field">{field.label}{field.values
            ? <select value={value} onChange={change}>{Object.entries(field.values).map(([key, caption]) => <option key={key} value={key}>{caption}</option>)}</select>
            : field.text ? <input value={value} onChange={change} maxLength={300} />
              : <input type="number" min={field.min} max={field.max} value={value} onChange={change} required />}</label>;
        })}</div>
        {!Object.keys(fields(spell, level, params)).length && <p>Rögzített formula. {spell.duration}.</p>}
      </fieldset>
      <div className="cost"><Flame size={30} /><strong>{cost?.ep ?? "–"} Ep</strong><div>{cost?.breakdown ?? "Ellenőrizd a beállításokat."}
        <small>{requesting && cost ? `${cost.ep * 10} szegmens könyörgés` : `Célszám: ${target ?? "–"} · ${cost?.duration ?? "–"}`}</small></div></div>
      {spell.key === "lathatatlansag-erzekelese" && cost?.params.variant === "double" && <p className="rule-note">A megduplázás hatóidejét a KM ellenőrizze.</p>}
      <label className="confirm"><input type="checkbox" checked={confirmed} disabled={started} onChange={e => setConfirmed(e.target.checked)} />
        {requesting ? "Az ima és a papi feltételek teljesültek." : `A célpont, a hatótáv és a komponensek rendben vannak: ${spell.components}.`}</label>
      {reason && <p className="rule-note" role="status">{reason}</p>}
      {started && <p className="rule-note">A varázslás megkezdődött. Elmondási idő: {spell.castTime}.</p>}
      <div className="actions"><button type="button" onClick={() => started ? submit(true) : onClose()}>{started ? "Megszakítás" : "Mégsem"}</button>
        <button className="gold" disabled={Boolean(reason) || !confirmed || (!requesting && mode === "manual" && !Number.isFinite(manualRoll))}>
          {requesting ? "Formula kikérése" : started ? "Próba feloldása" : "Varázslás indítása"}</button></div>
    </form>
  </Modal>;
}

function Result({ result }) {
  if (!result) return null;
  const successful = result.outcome === "success" || result.outcome === "critical-success";
  return <section className={`result frame ${successful ? "success" : "failure"}`} aria-live="polite">
    <h2>{successful ? <Check /> : <X />}{outcomes[result.outcome]}</h2>
    <div><strong>{result.name}</strong><p>{result.loss} Ep felhasználva
      {result.roll != null && ` · Dobás: ${result.roll === 100 ? "00" : result.roll} / ${result.target}`}</p>
      {successful && <p>{result.cost.effect} <b>Hatóidő: {result.cost.duration}.</b></p>}
      {result.consequence && <p>{result.consequence}</p>}
      {result.pending && <span className="tag">KM-elbírálásra vár</span>}
      {result.lesson && <p>{result.lesson}</p>}
      {result.refund > 0 && <p>{result.refund} Ep visszatérült.</p>}
      {result.response && <p>{responses[result.response]}</p>}
      {result.note && <p>KM: {result.note}</p>}</div>
  </section>;
}

function Ledger({ state, dispatch, onImport }) {
  const [note, setNote] = useState("");
  const [chosen, setChosen] = useState("");
  const [response, setResponse] = useState("");
  const [refund, setRefund] = useState(false);
  const [lessonKey, setLessonKey] = useState("");
  const [required, setRequired] = useState(3);
  const [modifier, setModifier] = useState(0);
  const pending = state.log.find(item => item.token === chosen);
  const illusion = catalog.find(spell => spell.key === pending?.key)?.illusion;
  const responseChoices = ["success", "critical-success"].includes(pending?.outcome) && illusion
    ? ["affected", illusion === "Valódi illúzió" ? "recognized" : "resisted"] : [];
  return <div className="ledger">
    <section className="parchment frame book"><h2><BookOpen /> Varázskönyv</h2>
      <h3>Elsajátított formulák</h3><ul>{catalog.filter(spell => state.learned.includes(spell.key)).map(spell => <li key={spell.key}>{spell.name}</li>)}</ul>
      <h3>Kikért formulák</h3>
      {Object.keys(state.requests).length ? <ul>{Object.entries(state.requests).map(([key, item]) =>
        <li key={key}>{catalog.find(spell => spell.key === key)?.name} · {item.cost.ep} Ep
          <button className="small" onClick={() => dispatch({ type: "cancel-request", id: key })}>Feloldás</button></li>)}</ul> : <p>Nincs kikért formula.</p>}
      <h3>Varázslási napló</h3>
      {state.log.length ? <ol>{state.log.map(entry => <li key={entry.token}>
        <b>{entry.name}</b> · {outcomes[entry.outcome]} · {entry.loss} Ep
        {entry.roll != null && ` · ${entry.roll === 100 ? "00" : entry.roll}/${entry.target}`}
        {entry.pending && <strong> · KM-re vár</strong>}{entry.response && <p>{responses[entry.response]}</p>}{entry.note && <p>{entry.note}</p>}</li>)}</ol> : <p>A napló még üres.</p>}
      <div className="actions">
        <button onClick={() => {
          const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = "arany-kodex-mentes.json";
          anchor.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}><Download size={16} /> Mentés</button>
        <label className="file-button"><Upload size={16} /> Visszatöltés<input type="file" accept=".json,application/json" onChange={onImport} /></label>
      </div>
    </section>
    <section className="parchment frame book"><h2><Shield /> KM-panel</h2>
      <label className="confirm"><input type="checkbox" checked={state.km}
        onChange={e => dispatch({ type: "km", value: e.target.checked })} /> Helyi KM-mód</label>
      {state.km && <><label className="confirm"><input type="checkbox" checked={state.codexPermission}
        onChange={e => dispatch({ type: "permission", value: e.target.checked })} /> Kódexengedély</label><p>Rögzítsd a tanult formulákat és a helyzeti következményeket. A tanulási próbákat, a rendi kivételeket, a Sorsdobást és a célpontok reakcióit a KM bírálja el.</p>
        <details><summary>Elsajátítás nyilvántartása</summary><p>Alapkönyv 153–154. o. A KM által meghatározott 2–10 egymást követő siker, a körülménytől függő nehézséggel.</p>
          {catalog.map(spell => <label className="confirm" key={spell.key}><input type="checkbox" checked={state.learned.includes(spell.key)}
            onChange={() => dispatch({ type: "learn", id: spell.key })} />{spell.name}
            {state.study[spell.key] && ` · ${state.study[spell.key].streak}/${state.study[spell.key].required} siker`}</label>)}
          <form onSubmit={event => {
            event.preventDefault();
            dispatch({ type: "study", id: lessonKey, required, modifier });
          }}>
            <label className="field">Gyakorlandó formula<select value={lessonKey} onChange={event => setLessonKey(event.target.value)} required>
              <option value="">Válassz ismeretlen formulát</option>
              {catalog.filter(spell => !state.learned.includes(spell.key)).map(spell => <option key={spell.key} value={spell.key}>{spell.name}</option>)}
            </select></label>
            <div className="fields"><label className="field">Szükséges sikerek<input type="number" min="2" max="10" value={required} onChange={event => setRequired(event.target.valueAsNumber)} required /></label>
              <label className="field">Tanulási nehézség módosítója<input type="number" min="0" max="11" value={modifier} onChange={event => setModifier(event.target.valueAsNumber)} required /></label></div>
            <button disabled={!lessonKey}>Gyakorlás jóváhagyása</button>
          </form></details>
        <form onSubmit={event => {
          event.preventDefault();
          dispatch({ type: "adjudicate", token: chosen, note, response, refund });
          setNote(""); setChosen(""); setResponse(""); setRefund(false);
        }}><label className="field">Elbírálandó varázslás<select value={chosen} onChange={e => { setChosen(e.target.value); setResponse(""); setRefund(false); }}>
          <option value="">Válassz naplóbejegyzést</option>{state.log.map(entry =>
            <option value={entry.token} key={entry.token}>{entry.name} · {outcomes[entry.outcome]}{entry.pending ? " · függőben" : ""}</option>)}</select></label>
          {pending && <p>{pending.consequence || "Rögzíthető a felismerés, ellenállás vagy helyzeti következmény."}</p>}
          {responseChoices.length > 0 && <label className="field">Célpont reakciója<select value={response} onChange={e => setResponse(e.target.value)}>
            <option value="">Válassz reakciót</option>{responseChoices.map(key => <option key={key} value={key}>{responses[key]}</option>)}</select></label>}
          {pending?.outcome === "critical-success" && !pending.refund && <label className="confirm">
            <input type="checkbox" checked={refund} onChange={event => setRefund(event.target.checked)} /> Az elköltött Ep visszatér
          </label>}
          <label className="field">KM-ítélet<textarea value={note} maxLength={500} onChange={e => setNote(e.target.value)} /></label>
          <button className="gold" disabled={!chosen || !note.trim()}>Elbírálás rögzítése</button>
        </form></>}
    </section></div>;
}

function SpellDetail({ spell, state, form, onCast }) {
  const baseline = castingQuote(state, spell, form, {});
  const cost = state.requests[spell.key]?.cost && form === "sacred" ? state.requests[spell.key].cost : baseline;
  const target = cost && targetNumber(state, form, spell, cost.difficulty);
  return <article className={`detail parchment frame ${spell.theme}`} aria-label="Varázslat-adatlap">
    <header className="detail-heading"><div className="portrait"><Art spell={spell} /></div>
      <div><span className="tag">{spell.illusion ?? "Érzékelő formula"}</span><h2>{spell.name}</h2><p>{spell.effect}</p></div></header>
    <dl className="principal"><div><dt><Dice5 /> Feladat nehézsége</dt><dd>{(state.study[spell.key] || (form === "sacred" && state.requests[spell.key])) ? cost?.difficulty : spell.difficulty}</dd></div>
      <div><dt><Aperture /> Létrehozási célszám</dt><dd>{target ?? "–"}%</dd></div>
      <div><dt><Flame /> Esszenciaigény</dt><dd>{spell.ep.label ?? (spell.ep.kind === "perUnit" ? `${spell.ep.amount} Ep / ${spell.ep.unit}` : `${spell.ep.amount} Ep`)}</dd></div></dl>
    <dl className="facts">{[["Típus", spell.type], ["Erő", spell.power], ["Hatótávolság", spell.range], ["Komponensek", spell.components],
      ["Elmondás", spell.castTime], ["Hatóidő", spell.duration]].map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    <details open><summary>Feltételek és ellenállás</summary><p>{spell.conditions}</p><p>{defenseText(spell)}</p>{spell.response && <p>{spell.response}</p>}</details>
    <footer><span>Alapkönyv · {spell.page}. oldal</span><button className="gold cast" onClick={onCast}><Sparkles size={22} />
      {form === "sacred" && !state.requests[spell.key] ? "Kikérem" : "Elvarázsol"}</button></footer>
  </article>;
}

function App() {
  const [state, dispatch] = useReducer((previous, action) => action.type === "load" ? action.value : transition(previous, action), null, () => {
    try { return restore(localStorage.getItem(storageKey)); } catch { return initialState; }
  });
  const [view, setView] = useState("spells");
  const [form, setForm] = useState("academic");
  const [filter, setFilter] = useState("");
  const [known, setKnown] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("lathatatlansag");
  const [casting, setCasting] = useState(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* JSON export remains available. */ }
  }, [state]);
  const visible = catalog.filter(spell => normalize(spell.name).includes(normalize(query.trim())) &&
    (!filter || (spell.illusion ?? "none") === filter) &&
    (!known || (known === "yes") === state.learned.includes(spell.key)));
  const spell = visible.find(item => item.key === selected) ?? visible[0];
  return <main className="layout">
    <header className="masthead frame"><div className="brand"><div className="seal"><Aperture size={43} /></div>
      <div><p>Illúziómágia</p><h1>Arany kódex</h1></div></div>
      <div className="resources" aria-label="Karakter erőforrásai">
        {[["Aktív Ep", state.active, Flame], ["Felszabadítható Ep", release(state), Sparkles],
          ["Szabad Ep", freeEp(state), Gem], ["Esszenciapajzs", state.shield, Shield]].map(([label, value, Icon]) =>
          <div key={label}><Icon size={20} /><span>{label}</span><b>{value}</b></div>)}</div></header>
    <nav className="tabs frame" aria-label="Kódex">
      {[["spells", "Varázslatok", LibraryBig], ["book", "Varázskönyv és KM", BookOpen], ["rules", "Szabályok", CircleHelp]].map(([id, label, Icon]) =>
        <button key={id} aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}><Icon size={24} />{label}</button>)}
    </nav>
    {message && <p className="notice" role="status">{message}</p>}
    {view === "spells" && <>
      <div className="toolbar frame"><label className="search"><Search size={22} /><input type="search" placeholder="Keresés a varázslatok között…" aria-label="Varázslat keresése" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <label><SlidersHorizontal size={19} /><select aria-label="Illúzió típusa" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">Összes típus</option><option>Valódi illúzió</option><option>Mentális illúzió</option><option value="none">Illúziótípus nélkül</option></select></label>
        <label><Eye size={19} /><select aria-label="Ismertség" value={known} onChange={e => setKnown(e.target.value)}>
          <option value="">Minden formula</option><option value="yes">Elsajátított</option><option value="no">Ismeretlen</option></select></label>
        <label><Sparkles size={19} /><select aria-label="Mágiaforma" value={form} onChange={e => setForm(e.target.value)}>
          <option value="academic">Akadémikus</option><option value="sacred">Szakrális</option></select></label></div>
      <div className="workspace"><section className="spell-list frame" aria-label="Varázslatlista"><header><span>Formulák</span><b>{visible.length}</b></header>
        {visible.map(item => <button key={item.key} data-spell={item.key} className={`spell-row parchment ${item.theme}`}
          aria-pressed={spell?.key === item.key} onClick={() => {
            setSelected(item.key);
            if (matchMedia("(max-width: 690px)").matches) requestAnimationFrame(() => document.querySelector(".detail")?.scrollIntoView({ block: "start" }));
          }}><Art spell={item} /><span><b>{item.name}</b><small>{item.illusion ?? "Érzékelés"}{!state.learned.includes(item.key) && " · ismeretlen"}</small></span>
          {!state.learned.includes(item.key) ? <Lock size={15} /> : <ChevronRight size={16} />}</button>)}
        {!visible.length && <p>Nincs találat.</p>}</section>
        <div className="detail-column">{spell && <SpellDetail spell={spell} state={state} form={form} onCast={() => setCasting(spell)} />}
          <Result result={state.result} /></div></div></>}
    {view === "book" && <Ledger state={state} dispatch={dispatch} onImport={async e => {
      const [file] = e.target.files;
      if (!file) return;
      try {
        const loaded = restore(await file.text());
        if (loaded === initialState) throw new Error();
        dispatch({ type: "load", value: loaded }); setMessage("A mentés visszatöltve.");
      } catch { setMessage("A kiválasztott fájl nem érvényes Arany kódex-mentés."); }
      e.target.value = "";
    }} />}
    {view === "rules" && <article className="parchment frame book"><h2><BookOpen /> A kódex szabályai</h2>
      <h3>Akadémikus mágia</h3><p>A formula elsajátítása, a mágiahasználati szint és a nehézség határozza meg a próbát. A rendi specializáció előnyeit a rend szabályai alapján a KM bírálja el. A helyi karakter rendi bónusz nélküli tesztkarakter.</p>
      <h3>Szakrális mágia</h3><p>A papi engedély és Elhivatottság szükséges. A kikérés imát és Ep-foglalást igényel. A próba az Elhivatottság sorát használja a Smaragd Táblán. Használat után a formulát ismét ki kell kérni.</p>
      <h3>Valódi és mentális illúzió</h3><p>{defenseText(catalog.find(item => item.key === "tundertuz"))}</p><p>{defenseText(catalog.find(item => item.key === "buzfal"))}</p>
      <p>Alapkönyv 151–165., 235–236. o. · Első kiadás erratája.</p></article>}
    <footer className="foot"><Hourglass size={16} /> Helyi tesztkarakter · Arany kódex</footer>
    {casting && <CastDialog key={`${form}-${casting.key}`} spell={casting} form={form} state={state}
      dispatch={dispatch} onClose={() => setCasting(null)} />}
  </main>;
}

createRoot(document.getElementById("arany")).render(<App />);
