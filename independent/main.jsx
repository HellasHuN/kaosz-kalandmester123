import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { adjudicate, cast, character, eligible, formulas, freeEp, limits, newSession, prepare, quote, restore, storageKey, targetFor } from "./rules.js";
import "./style.css";

const normalized = value => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("hu");
const art = import.meta.glob("./art/*.webp", { eager: true, import: "default" });
const types = [...new Set(formulas.map(spell => spell.type))];
const status = { success: "Sikeres varázslás", failure: "Sikertelen varázslás", pending: "KM-elbírálásra vár", adjudicated: "KM által elbírálva" };

function Illustration({ spell }) {
  return <span className="illustration" aria-hidden="true"
    style={{ backgroundImage: `url(${art["./art/" + spell.slug + ".webp"] ?? art["./art/vault.webp"]})` }} />;
}

function Dialog({ title, onClose, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="parchment frame modal" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header><h2>{title}</h2><button className="close" onClick={onClose} aria-label="Bezárás">×</button></header>
    {children}
  </dialog>;
}

function Casting({ spell, state, path, gm, onClose, update, onResult }) {
  const [values, setValues] = useState(() => Object.fromEntries(spell.fields.map(field =>
    [field.key, field.options?.[0] ?? (field.text ? "" : field.min)])));
  const [mode, setMode] = useState("auto");
  const [confirmed, setConfirmed] = useState(false);
  const [roll, setRoll] = useState("");
  const [decision, setDecision] = useState("success");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  const slot = useRef(crypto.randomUUID());
  const cost = quote(spell, { ...values, gm }, state);
  const target = targetFor(spell, path, cost.difficulty ?? spell.difficulty);
  const prepared = state.prepared.filter(entry => entry.spellId === spell.id);
  const hasPreparation = prepared.some(entry => entry.ep === cost.ep);
  const enough = !cost.error && cost.baseEp <= limits.release && cost.ep <= freeEp(state) + (path === "sacred" && hasPreparation ? cost.ep : 0);

  function run() {
    const next = cast(state, spell, { ...values, gm, confirmed, mode, roll: roll === "00" ? 100 : Number(roll), decision, reason }, path, slot.current);
    if (next === state) return setNotice("A varázslást nem lehet rögzíteni. Ellenőrizd a jogosultságot, a dobást és a feltételeket.");
    update(next);
    onResult(next.log[0]);
  }

  return <Dialog title={"Varázslás – " + spell.name} onClose={onClose}>
    <div className="modalBody">
      <fieldset><legend>Kérsz kockadobást?</legend>
        <div className="mode">{[["auto", "Igen, automatikus"], ["manual", "Kézi dobás"], ["gm", "Nem · KM"]].map(([id, label]) =>
          <button key={id} type="button" disabled={id === "gm" && !gm} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>)}</div>
        {mode === "manual" && <label>D100 eredménye <input inputMode="numeric" value={roll} placeholder="01–99 vagy 00" onChange={event => setRoll(event.target.value)} /></label>}
        {mode === "gm" && <div className="fields"><label>Elbírálás<select value={decision} onChange={event => setDecision(event.target.value)}><option value="success">Siker</option><option value="failure">Sikertelenség</option></select></label>
          <label>Indoklás<input value={reason} onChange={event => setReason(event.target.value)} /></label></div>}
      </fieldset>
      {spell.fields.length > 0 && <fieldset><legend>Varázslás beállításai</legend><div className="fields">
        {spell.fields.map(field => <label key={field.key}>{field.label}
          {field.options ? <select aria-label={field.label} value={values[field.key]} onChange={event => setValues({ ...values, [field.key]: field.options.find(value => String(value) === event.target.value) })}>
            {field.options.map(option => <option key={option}>{option}</option>)}</select>
            : <input type={field.text ? "text" : "number"} min={field.min} max={field.max} value={Number.isNaN(values[field.key]) ? "" : values[field.key]}
              onChange={event => setValues({ ...values, [field.key]: field.text ? event.target.value : event.target.valueAsNumber })} />}
        </label>)}
      </div></fieldset>}
      <section className="cost"><h3>Számított esszenciaköltség</h3>
        {cost.error ? <p>{cost.error}</p> : <div className="costGrid"><strong>{cost.ep} Ep</strong><ul>
          {cost.parts.map(([label, ep]) => <li key={label}>{label} <b>{ep} Ep</b></li>)}</ul></div>}
        <p>Célszám {target ?? "—"}{!cost.error && ` · Erő ${cost.power} · Elmondás ${cost.castTime} · Hatóidő ${cost.duration}`}</p>
        {!cost.error && cost.detail && <p>{cost.detail}</p>}
        {!cost.error && !enough && <p role="status">Kevés a szabad vagy felszabadítható esszencia.</p>}
      </section>
      <label className="check"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} /> A célpontot, a komponenseket és a helyzeti feltételeket ellenőriztem.</label>
      {path === "sacred" && <section className="sacred">
        <p>Kikéréshez 1–3 perc invokáció és Ep-nként 10 szegmens ima szükséges. Az áldozatot a papság szabálya határozza meg. Kikért példányok: {prepared.length}.</p>
        <button className="ink" disabled={!confirmed || !eligible(state, spell, path) || cost.error || cost.ep > Math.min(freeEp(state), limits.release)}
          onClick={() => { update(prepare(state, spell, cost, confirmed)); setNotice("A befejezett ima kikérése rögzítve."); }}>Befejezett ima rögzítése</button>
      </section>}
      {notice && <p role="status">{notice}</p>}
      <footer className="actions"><button className="ink" onClick={onClose}>Mégsem</button>
        <button className="glow" disabled={!confirmed || !enough || (path === "sacred" && !hasPreparation)} onClick={run}>Varázslás indítása</button></footer>
    </div>
  </Dialog>;
}

function Result({ entry, onBook }) {
  return <section className={"result frame " + (entry.result === "success" ? "green" : "red")} aria-live="polite">
    <span className="resultSeal" aria-hidden="true">{entry.result === "success" ? "✓" : "×"}</span>
    <h2>{entry.result === "success" ? status.success : status.failure}</h2>
    <p><strong>{entry.name}</strong> · {entry.roll == null ? "KM-döntés" : `Dobás ${entry.roll === 100 ? "00" : entry.roll} / ${entry.target}`}</p>
    {entry.outcome && <p>{entry.outcome} · {status[entry.status]}</p>}
    <p>Felhasznált esszencia: <b>{entry.ep} Ep</b>{entry.result === "success" && ` · ${entry.duration}`}</p>
    {entry.result === "success" && <p>{entry.detail || formulas.find(spell => spell.id === entry.spellId)?.effect}</p>}
    {entry.status === "pending" && <button className="ink" onClick={onBook}>KM-panel megnyitása</button>}
  </section>;
}

function Book({ state, path, gm, setGm, update, notice, onImport, onExport, onSelect }) {
  const file = useRef(null);
  return <section className="parchment frame book" aria-label="Varázskönyv és KM-panel">
    <h2>Varázskönyv és KM-panel</h2>
    <div className="bookActions"><button className="ink" onClick={onExport}>Mentés exportálása</button>
      <button className="ink" onClick={() => file.current.click()}>Mentés visszatöltése</button>
      <input hidden ref={file} type="file" accept=".json,application/json" onChange={event => {
        if (event.target.files[0]) onImport(event.target.files[0]);
        event.target.value = "";
      }} /></div>
    <label className="check"><input type="checkbox" checked={gm} onChange={event => setGm(event.target.checked)} /> Helyi KM szerepkör</label>
    {notice && <p role="status">{notice}</p>}
    <div className="bookColumns">
      <section><h3>{path === "academic" ? "Elsajátított formulák" : "Papi jogosultságok és kikérések"}</h3>
        {gm && (path === "academic" ? <p className="ruleNote">Elsajátítás rögzítése: a KM által megállapított 2–10 egymást követő siker után. A tanulási helyzet növelheti a nehézséget, a tanulási rontás visszahatással járhat. Alapkönyv, 153–154. o.</p>
          : <p className="ruleNote">A papság által hozzáférhető formulákat engedélyezd. A használathoz minden példányt külön kell kikérni. Alapkönyv, 155–156. o.</p>)}
        <ul className="knownList">{formulas.filter(spell => gm || eligible(state, spell, path)).map(spell => <li key={spell.id}>
          <button onClick={() => onSelect(spell)}>{spell.name}</button>
          {gm && <label><input type="checkbox" aria-label={spell.name + " jogosultság"} checked={eligible(state, spell, path)}
            onChange={event => {
              const key = path === "academic" ? "known" : "permissions";
              const ids = event.target.checked ? [...state[key], spell.id] : state[key].filter(id => id !== spell.id);
              update({ ...state, [key]: ids, prepared: path === "sacred" && !event.target.checked
                ? state.prepared.filter(entry => entry.spellId !== spell.id) : state.prepared });
            }} />{path === "academic" ? "Ismert" : "Engedélyezett"}</label>}
        </li>)}</ul>
        {path === "sacred" && state.prepared.map((entry, index) => <p key={index}>{formulas.find(spell => spell.id === entry.spellId)?.name} · {entry.ep} Ep kikérve</p>)}
      </section>
      <section><h3>Varázslási napló</h3>
        {!state.log.length && <p>Még nincs rögzített próbálkozás.</p>}
        {state.log.map(entry => <article key={entry.id} className="journal">
          <strong>{entry.name}</strong> · {status[entry.status]}
          <p>{entry.roll == null ? "KM-döntés" : `Dobás ${entry.roll === 100 ? "00" : entry.roll} / ${entry.target}`} · {entry.ep} Ep</p>
          {entry.outcome && <p>{entry.outcome}</p>}{entry.note && <p>{entry.note}</p>}
          {gm && entry.status === "pending" && <form onSubmit={event => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            update(adjudicate(state, entry.id, Number(data.get("ep")), String(data.get("note")), gm));
          }}>
            <label>Végleges Ep-levonás<input type="number" name="ep" min="0" max={freeEp(state)} required defaultValue={Math.min(entry.quotedEp, freeEp(state))} /></label>
            <label>Következmény és indoklás<textarea name="note" required /></label>
            <button className="ink">Elbírálás mentése</button>
          </form>}
        </article>)}
      </section>
    </div>
  </section>;
}

function App() {
  const [state, update] = useState(() => { try { return restore(localStorage.getItem(storageKey)); } catch { return newSession(); } });
  const [path, setPath] = useState("academic");
  const [gm, setGm] = useState(false);
  const [view, setView] = useState("codex");
  const [selected, setSelected] = useState(formulas.find(spell => spell.slug === "esszencia-erzekelese"));
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [known, setKnown] = useState("");
  const [casting, setCasting] = useState(false);
  const [entry, setEntry] = useState(null);
  const [notice, setNotice] = useState("");
  const [storageError, setStorageError] = useState(false);
  const detail = useRef(null);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [state]);
  const displayed = formulas.filter(spell => normalized(spell.name).includes(normalized(query)) &&
    (!type || spell.type === type) && (!known || eligible(state, spell, path) === (known === "known")));
  const visible = displayed.find(spell => spell.id === selected.id) ?? displayed[0];
  const activeResult = state.log.find(item => item.id === entry?.id);

  function navigate(spell) {
    setSelected(spell);
    setView("codex");
    setEntry(null);
    if (window.matchMedia("(max-width: 720px)").matches) requestAnimationFrame(() => detail.current?.scrollIntoView({ block: "start" }));
  }

  function exportSave() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "kaosz-varazskonyv.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main className="vault">
    <header className="masthead frame">
      <div className="brand"><span className="crest" aria-hidden="true">✦</span><div><h1>Kódexfüggetlen mágia</h1><p>{character.name} · offline tesztkarakterek</p></div></div>
      <div className="reserves">{[["Aktív Ep", state.activeEp], ["Felszabadítható Ep", limits.release], ["Szabad Ep", freeEp(state)], ["Esszenciapajzs", state.shield]].map(([label, value]) =>
        <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <nav aria-label="Kódex navigáció">
        <button aria-pressed={view === "codex"} onClick={() => setView("codex")}>✦ Kódex</button>
        <button aria-pressed={view === "book"} onClick={() => setView("book")}>▤ Varázskönyv</button>
        <label>Mágiaút <select aria-label="Mágiaút" value={path} onChange={event => { setPath(event.target.value); setEntry(null); }}><option value="academic">Akadémikus</option><option value="sacred">Szakrális</option></select></label>
      </nav>
    </header>
    {storageError && <p role="alert">A böngészőben nem sikerült a mentés. A Varázskönyvből exportálható az állapot.</p>}
    {view === "book" ? <Book {...{ state, path, gm, setGm, update, notice }} onSelect={spell => { setQuery(""); setType(""); setKnown(""); navigate(spell); }}
      onExport={exportSave} onImport={async file => {
        try { update(restore(await file.text())); setNotice("Varázskönyv visszatöltve."); }
        catch { setNotice("A mentés érvénytelen vagy nem olvasható."); }
      }} /> : <div className="layout">
      <aside className="catalog frame" aria-label="Varázslatlista">
        <div className="filters">
          <input type="search" aria-label="Varázslat keresése" placeholder="Keresés a varázslatok között…" value={query} onChange={event => setQuery(event.target.value)} />
          <select aria-label="Varázslattípus" value={type} onChange={event => setType(event.target.value)}><option value="">Összes típus</option>{types.map(value => <option key={value}>{value}</option>)}</select>
          <select aria-label="Ismertség" value={known} onChange={event => setKnown(event.target.value)}><option value="">Összes formula</option><option value="known">{path === "academic" ? "Ismert" : "Engedélyezett"}</option><option value="unknown">{path === "academic" ? "Ismeretlen" : "Nincs engedély"}</option></select>
        </div>
        <div className="spellList">{displayed.map(spell => <button key={spell.id} className="spell" aria-pressed={spell.id === visible?.id} onClick={() => navigate(spell)}>
          <Illustration spell={spell} /><span><strong>{spell.name}</strong><small>{eligible(state, spell, path) ? (path === "academic" ? "Ismert" : "Engedélyezett") : (path === "academic" ? "Ismeretlen" : "Nincs engedély")}</small></span>
        </button>)}</div>
        {displayed.length === 0 && <p className="empty">Nincs találat.</p>}
      </aside>
      <div className="detailColumn" ref={detail}>
        {visible && <article className="parchment frame detail">
          <div className="folio"><span>{visible.type}</span><span>Alapkönyv · {visible.page}. oldal</span></div>
          <div className="spellHero"><Illustration spell={visible} /><div><h2>{visible.name}</h2><p>{visible.effect}</p></div></div>
          <dl>{[
            ["Feladat nehézsége", visible.difficulty], ["Létrehozási esély", (targetFor(visible, path, visible.difficulty) ?? "—") + "%"],
            ["Esszenciaigény", visible.ep.label ?? (visible.perUnit ? visible.perUnit.amount + " Ep / " + visible.perUnit.unit : visible.ep.amount + " Ep")],
            ["Erő", visible.power], ["Hatótávolság", visible.range === "zóna" ? limits.zoneM + " m (zóna)" : visible.range === "zóna/2" ? limits.zoneM / 2 + " m (fél zóna)" : visible.range],
            ["Komponensek", visible.components], ["Elmondási idő", visible.castTime], ["Hatóidő", visible.duration === "lásd alább" ? "A vérégetés megszakadásáig" : visible.duration],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p className="resistance">Mágikus ellenállás: direkt és indirekt hatásnál a célpont jogosult lehet pajzspróbára. A létrehozási dobás önmagában nem dönti el a célpont ellenállását. Az egyedi szabály a leírásban szerepel.</p>
          <footer className="actions"><span>{eligible(state, visible, path) ? (path === "academic" ? "Elsajátított formula" : "Papi engedély rögzítve") : "KM-jóváhagyás szükséges"}</span>
            <button className="glow" disabled={!eligible(state, visible, path)} onClick={() => setCasting(true)}>✦ Elvarázsol</button></footer>
        </article>}
        {activeResult && <Result entry={activeResult} onBook={() => setView("book")} />}
      </div>
    </div>}
    {casting && visible && <Casting key={visible.id + path} spell={visible} {...{ state, path, gm, update }}
      onClose={() => setCasting(false)} onResult={result => {
        setCasting(false);
        setEntry(result);
        requestAnimationFrame(() => document.querySelector(".result")?.scrollIntoView({ block: "nearest" }));
      }} />}
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
