import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BookOpen, Clover, Dices, Leaf, Search, Shield, Sparkles } from "lucide-react";
import { emeraldParameter, emeraldSpells, resolveEmeraldFormula } from "./formulas.js";
import { academicMagicTrial, magicLimits, readMagic, spellAccess } from "../magiaSzabalyok.js";
import { emeraldEffects } from "./effects.js";
import "./emerald.css";

const storageKey = "kaosz.smaragd.v1";
const types = [...new Set(emeraldSpells.flatMap(spell => spell.type.split(/\s*\/\s*/u).map(type => type.replace(/ \(.*/u, "").toLocaleLowerCase("hu"))))].sort((a, b) => a.localeCompare(b, "hu"));
const byId = new Map(emeraldSpells.map(spell => [spell.id, spell]));

function fixture(form) {
  const druid = form === "sacred";
  return {
    stats: [50, 50, 50, 150],
    skills: { "Mágiaelmélet": 10, "Mágiahasználat (akadémikus)": druid ? 0 : 10, "Elhivatottság*": druid ? 10 : 0, Esszenciafelszabadítás: 10 },
    magic: {
      activeEp: 150, druid, patron: druid ? "Zhénia" : "", sacredCodices: druid ? ["Smaragd"] : [],
      acquisitions: druid ? [] : ["novenykereses", "medvemancs", "eletadas", "pokhalo"].map(id => ({ spellId: "official:" + id, form })),
      castingLog: [],
    },
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.academic?.magic && saved?.sacred?.magic) return saved;
  } catch {
    // A sérült helyi mentést a tesztkarakterek alapállapota váltja fel.
  }
  return { academic: fixture("academic"), sacred: fixture("sacred") };
}

function App() {
  const [characters, setCharacters] = useState(load);
  const [form, setForm] = useState("academic");
  const [page, setPage] = useState("spells");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [knowledge, setKnowledge] = useState("");
  const [selection, setSelection] = useState("official:novenykereses");
  const [dialog, setDialog] = useState(false);
  const [result, setResult] = useState(null);
  const character = characters[form];
  const magic = readMagic(character);
  const limits = magicLimits(character);
  const reserved = magic.acquisitions.reduce((sum, entry) => sum + (entry.ep ?? 0), 0);
  const available = magic.activeEp - reserved;
  const known = id => magic.acquisitions.some(entry => entry.spellId === id && entry.form === form);
  const list = emeraldSpells.filter(spell =>
    spell.name.toLocaleLowerCase("hu").includes(search.toLocaleLowerCase("hu").trim()) &&
    (!type || spell.type.split(/\s*\/\s*/u).some(item => item.replace(/ \(.*/u, "").toLocaleLowerCase("hu") === type)) &&
    (!knowledge || known(spell.id) === (knowledge === "known")));
  const spell = list.find(item => item.id === selection) ?? list[0];

  function update(change) {
    setCharacters(previous => {
      const current = previous[form];
      return { ...previous, [form]: { ...current, magic: change(current, readMagic(current)) } };
    });
  }

  function save() {
    localStorage.setItem(storageKey, JSON.stringify(characters));
    setResult({ message: "A tesztkarakterek mentése elkészült." });
  }

  return <main>
    <header className="hero">
      <div className="crest"><Clover size={43}/></div>
      <div><p>Természetmágia</p><h1>Smaragd kódex</h1></div>
      <dl className="resources">
        <div><dt>Aktív Ep</dt><dd>{magic.activeEp}</dd></div>
        <div><dt>Felszabadítható Ep</dt><dd>{limits.release}</dd></div>
        <div><dt>Szabad Ep</dt><dd>{available}</dd></div>
        <div><dt>Esszenciapajzs</dt><dd>{magic.shield ?? limits.shield}</dd></div>
      </dl>
    </header>
    <nav aria-label="Kódex">
      <button className={page === "spells" ? "active" : ""} onClick={() => setPage("spells")}><Leaf/> Varázslatok</button>
      <button className={page === "book" ? "active" : ""} onClick={() => setPage("book")}><BookOpen/> Varázskönyv</button>
      <button className={page === "gm" ? "active" : ""} onClick={() => setPage("gm")}><Shield/> KM-panel</button>
      <label>Tesztkarakter <select value={form} onChange={event => { setForm(event.target.value); setResult(null); }}>
        <option value="academic">Akadémikus mágus</option><option value="sacred">Zhénia druidája</option>
      </select></label>
    </nav>
    {page === "spells" ? <>
      <div className="filters">
        <select aria-label="Varázslattípus" value={type} onChange={event => setType(event.target.value)}><option value="">Összes típus</option>{types.map(item => <option key={item}>{item}</option>)}</select>
        <label className="search"><Search size={19}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Keresés a varázslatok között…" aria-label="Keresés a varázslatok között"/></label>
        <select aria-label="Ismertség" value={knowledge} onChange={event => setKnowledge(event.target.value)}><option value="">Összes formula</option><option value="known">Rögzített</option><option value="unknown">Egyéb</option></select>
      </div>
      <div className="spread">
        <aside aria-label="Varázslatlista">{list.map(item => <button className={item === spell ? "selected" : ""} key={item.id} onClick={() => setSelection(item.id)}><span className="glyph"><Leaf size={22}/></span><span>{item.name}<small>{item.deityOnly ? "Zhénia" : item.druidOnly ? "Druida" : item.druidOrShaman ? "Druida vagy sámán" : known(item.id) ? "Rögzítve" : item.type}</small></span></button>)}</aside>
        {spell ? <article className="parchment">
          <div className="spell-title"><div className="medallion"><Clover size={60}/></div><div><p>Alapkönyv · {spell.page}. oldal</p><h2>{spell.name}</h2></div></div>
          <p className="spell-effect">{emeraldEffects[spell.id.slice(9)]}</p>
          <dl className="facts">{Object.entries({
            Típus: spell.type, Nehézség: spell.difficulty, Esszenciaigény: spell.ep.label ?? (spell.ep.unit ? `${spell.ep.amount} Ep / ${spell.ep.unit}` : `${spell.ep.amount} Ep`),
            Erő: spell.power, Hatótávolság: spell.range, Komponensek: spell.id === "official:mereg-erzekelese" ? `${spell.components}, üvegcse tiszta víz` : spell.components, "Elmondási idő": spell.castTime, Hatóidő: spell.duration,
          }).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <div className="actions"><button className="primary" onClick={() => setDialog(true)}><Sparkles/> Elvarázsol</button></div>
        </article> : <article className="parchment"><h2>Nincs találat</h2></article>}
      </div>
    </> : <article className="parchment">
      <h2>{page === "book" ? "Varázskönyv" : "KM-panel"}</h2>
      {page === "book" && <>
        <h3>Rögzített formulák</h3>
        {magic.acquisitions.length ? <ul>{magic.acquisitions.map(entry => <li key={entry.spellId}>{byId.get(entry.spellId)?.name}{entry.ep != null && ` · ${entry.ep} Ep`}</li>)}</ul> : <p>Nincs rögzített formula.</p>}
      </>}
      <h3>{page === "book" ? "Varázslási napló" : "Függőben lévő elbírálások"}</h3>
      {magic.castingLog.filter(entry => page === "book" || entry.pending).map(entry => <div className="log" key={entry.id}>
        <strong>{entry.name}</strong> · {entry.message} · {entry.ep} Ep
        {entry.pending && page === "gm" && <form onSubmit={event => {
          event.preventDefault();
          const resolution = new FormData(event.currentTarget).get("resolution").trim();
          if (!resolution) return;
          update((_, current) => ({ ...current, castingLog: current.castingLog.map(item => item.id === entry.id ? { ...item, pending: false, message: `${item.message} · ${resolution}` } : item) }));
        }}><label>KM-döntés <input name="resolution" required /></label> <button>Elbírálás rögzítése</button></form>}
      </div>)}
      <div className="actions"><button onClick={save}>Mentés</button><button onClick={() => { setCharacters(load()); setResult({ message: "Helyi állapot visszatöltve." }); }}>Visszatöltés</button></div>
    </article>}
    {result && <section className={`result ${result.ok === false ? "failure" : ""}`} role="status">
      <strong>{result.message}</strong>{result.name && <p>{result.name} · {result.ep} Ep · {result.duration}{result.roll != null && ` · Dobás: ${result.roll} / ${result.target}`}</p>}
      {result.effect && <p>{result.effect}</p>}
      <button onClick={() => setResult(null)} aria-label="Eredmény bezárása">×</button>
    </section>}
    {dialog && spell && <CastDialog key={spell.id} {...{ spell, form, character, magic, available, limits, update }} close={() => setDialog(false)} onResult={entry => { setResult(entry); setDialog(false); }}/>}
  </main>;
}

function CastDialog({ spell, form, character, magic, available, limits, update, close, onResult }) {
  const committing = useRef(false);
  const parameter = emeraldParameter(spell);
  const reservation = magic.acquisitions.find(entry => entry.form === "sacred" && entry.spellId === spell.id);
  const [amount, setAmount] = useState(reservation?.amount ?? parameter?.min ?? parameter?.options?.[0][0] ?? "");
  const [druidForest, setDruidForest] = useState(reservation?.druidForest ?? false);
  const [confirmed, setConfirmed] = useState(false);
  const [mode, setMode] = useState("auto");
  const [manual, setManual] = useState("");
  const [judgment, setJudgment] = useState("success");
  const [authorized, setAuthorized] = useState(false);
  const [hoursMultiplier, setHoursMultiplier] = useState(reservation?.hoursMultiplier ?? 1);
  const cost = resolveEmeraldFormula(spell, { amount: amount === "" ? undefined : Number(amount), druidForest, hoursMultiplier });
  const access = spellAccess(character, magic, spell, form);
  const rollCharacter = form === "academic" ? character : { ...character, skills: { ...character.skills, "Mágiahasználat (akadémikus)": character.skills["Elhivatottság*"] } };
  const target = cost ? academicMagicTrial(rollCharacter, form === "academic" ? magic : {}, spell, cost.difficulty).target : null;
  const affordable = cost && cost.ep <= available + (reservation?.ep ?? 0) && cost.ep <= limits.release;
  const ready = access.allowed && confirmed && affordable && target != null && (!reservation || reservation.ep === cost.ep);
  const roll = manual === "00" ? 100 : Number(manual);
  const validRoll = /^\d{1,3}$/u.test(manual) && roll >= 1 && roll <= 100;
  const canSubmit = ready && (access.recorded ? (mode !== "manual" || validRoll) && (mode !== "gm" || authorized) : authorized);
  function commit(event) {
    event.preventDefault();
    if (!canSubmit || committing.current) return;
    if (!access.recorded) {
      update((_, current) => ({ ...current, acquisitions: [...current.acquisitions, { spellId: spell.id, form, ...(form === "sacred" && { ep: cost.ep, amount, druidForest, hoursMultiplier }) }] }));
      return;
    }
    committing.current = true;
    const rolled = mode === "auto" ? 1 + Math.floor(Math.random() * 100) : mode === "manual" ? roll : null;
    const ok = rolled == null ? judgment === "success" : rolled !== 100 && (rolled <= target || rolled === 1);
    const criticalSuccess = rolled === 1 && target !== 1;
    const criticalFailure = rolled === 100;
    const backlash = !ok && rolled != null && rolled - target >= 30;
    const pending = criticalSuccess || criticalFailure || backlash;
    const message = criticalSuccess ? "Abszolút siker · KM-döntés" : criticalFailure ? "Fatális rontás · Sorsdobás és KM-döntés" : backlash ? "Sikertelen varázslás · visszahatás" : ok ? "Sikeres varázslás!" : "Sikertelen varázslás!";
    const entry = { id: crypto.randomUUID(), name: spell.name, ep: cost.ep, duration: cost.duration, effect: ok ? emeraldEffects[spell.id.slice(9)] : "", roll: rolled, target, ok, pending, message };
    update((_, current) => ({ ...current, activeEp: current.activeEp - cost.ep, castingLog: [...current.castingLog, entry], acquisitions: reservation ? current.acquisitions.filter(item => item !== reservation) : current.acquisitions }));
    onResult(entry);
  }
  return <div className="overlay" onKeyDown={event => { if (event.key === "Escape") close(); }}>
    <form className="parchment cast" role="dialog" aria-modal="true" aria-labelledby="cast-title" onSubmit={commit}>
      <div className="dialog-head"><Dices/><h2 id="cast-title">Varázslás – {spell.name}</h2><button type="button" onClick={close} aria-label="Bezárás">×</button></div>
      {parameter && <label>{parameter.label} {parameter.options ? <select value={amount} onChange={event => setAmount(event.target.value)}>{parameter.options.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select> : <input type="number" value={amount} min={parameter.min} max={parameter.max} onChange={event => setAmount(event.target.value)} required/>}</label>}
      {["official:orzok-teremtese", "official:tiltok-teremtese"].includes(spell.id) && <label><input type="checkbox" checked={druidForest} onChange={event => setDruidForest(event.target.checked)}/> Druidaerdőben</label>}
      {spell.id === "official:huseges-or" && <label>Hatóidő szorzója <input type="number" min="1" value={hoursMultiplier} onChange={event => setHoursMultiplier(Number(event.target.value))} required/></label>}
      <div className="cost"><strong>{cost ? `${cost.ep} Ep` : "—"}</strong><span>Célszám {target ?? "—"} · Szabad Ep {available}</span></div>
      {access.reasons.map(reason => <p key={reason}>{reason}</p>)}
      {form === "sacred" && access.allowed && !reservation && cost && <p>Zhénia kikérése: étel- és italáldozat, 1–3 perc invokáció, majd {cost.ep * 10} szegmens ima.</p>}
      {reservation && cost && reservation.ep !== cost.ep && <p>A kikért formula {reservation.ep} Ep-re szól.</p>}
      {cost && target == null && <p>A választott nehézséghez nincs kiszámítható célszám.</p>}
      {cost && !affordable && <p>Elégtelen szabad vagy felszabadítható Ep.</p>}
      <label><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}/> A helyzeti és komponensfeltételek ellenőrizve</label>
      {!access.recorded && access.allowed && <label><input type="checkbox" checked={authorized} onChange={event => setAuthorized(event.target.checked)}/> {form === "sacred" ? "A kikérés megtörtént" : "KM igazolta a formula elsajátítását"}</label>}
      {access.recorded && <>
        <label>Kérsz kockadobást? <select value={mode} onChange={event => setMode(event.target.value)}><option value="auto">Igen, automatikus</option><option value="manual">Igen, kézi</option><option value="gm">Nem, KM-elbírálás</option></select></label>
        {mode === "manual" && <label>Dobáseredmény <input inputMode="numeric" value={manual} onChange={event => setManual(event.target.value)} required/></label>}
        {mode === "gm" && <><label><input type="checkbox" checked={authorized} onChange={event => setAuthorized(event.target.checked)}/> KM-jóváhagyás</label><label>Eredmény <select value={judgment} onChange={event => setJudgment(event.target.value)}><option value="success">Sikeres</option><option value="failure">Sikertelen</option></select></label></>}
      </>}
      <div className="actions">{reservation && <button type="button" onClick={() => {
        update((_, current) => ({ ...current, acquisitions: current.acquisitions.filter(entry => entry !== reservation) }));
        close();
      }}>Kikérés elengedése</button>}<button type="button" onClick={close}>Mégsem</button><button className="primary" disabled={!canSubmit}>{access.recorded ? "Varázslás indítása" : form === "sacred" ? "Kikérés rögzítése" : "Elsajátítás rögzítése"}</button></div>
    </form>
  </div>;
}

createRoot(document.getElementById("root")).render(<App/>);
