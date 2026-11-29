import { useState } from "react";
import { createRoot } from "react-dom/client";
import { azureSpells } from "../../varazslatAdatok.js";
import { academicMagicTrial } from "../../magiaSzabalyok.js";
import { azureDescriptions } from "./descriptions.js";
import { azureCost, azureDuration, classifyAzureRoll } from "./rules.js";
import "./screen.css";

const storageKey = "kaosz.azure.standalone.v1";
const demo = { ep: 120, maximum: 120, release: 108, shield: 40, academic: 10, sacred: 10,
  learned: azureSpells.filter(spell => spell.id !== "official:arasztas").map(spell => spell.id), prayers: [], log: [] };
const outcomes = { success: "Sikeres varázslás", failure: "Sikertelen varázslás",
  "critical-success": "Abszolút siker", "critical-failure": "Fatális rontás",
  backlash: "Sikertelen varázslás • visszahatás", pending: "KM-elbírálásra vár" };
const normal = value => value.toLocaleLowerCase("hu").normalize("NFD").replace(/\p{Diacritic}/gu, "");
const art = spell => `${import.meta.env.BASE_URL}magic-azure/${spell.id.split(":")[1]}.webp`;
const units = spell => spell.ep.kind === "perUnit";
const components = spell => spell.id === "official:vizkozpont"
  ? `${spell.components}, anyagi (tiszta víz, legalább 1 dl a központhoz)`
  : spell.components;

const spellType = [...new Set(azureSpells.map(spell => spell.type))];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Array.isArray(saved.log) && Array.isArray(saved.prayers) && Array.isArray(saved.learned)) return saved;
  } catch {
    // Storage can be unavailable in a browser that blocks local data.
  }
  return demo;
}

function costLabel(spell) {
  const { ep } = spell;
  if (ep.kind === "fixed") return `${ep.amount} Ep`;
  if (ep.kind === "perUnit") return `${ep.amount} Ep / ${ep.unit}`;
  return ep.label;
}

function Result({ entry }) {
  return <section className={`result ${entry.outcome}`} aria-live="polite">
    <h2>{outcomes[entry.outcome]}</h2>
    <p><strong>{entry.name}</strong> · {entry.ep} Ep</p>
    {entry.roll != null && <p>Dobás {entry.roll === 100 ? "00" : entry.roll} · Célszám {entry.target}</p>}
    {entry.note && <p>{entry.note}</p>}
    {entry.effect && <p>{entry.effect} · {entry.duration}</p>}
  </section>;
}

function Codex() {
  const [character, setCharacter] = useState(load);
  const [selected, select] = useState(azureSpells[0]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [known, setKnown] = useState("all");
  const [form, setForm] = useState("academic");
  const [tab, setTab] = useState("spells");
  const [setup, setSetup] = useState(null);
  const [result, setResult] = useState(null);
  const [km, setKm] = useState(false);
  const [message, setMessage] = useState("");
  const [decision, setDecision] = useState("");
  const held = character.log.filter(attempt => attempt.outcome === "pending" && attempt.awaiting)
    .reduce((total, attempt) => total + attempt.ep, 0);
  const free = character.ep - held - character.prayers.reduce((total, prayer) => total + prayer.ep, 0);
  const knownSpell = spell => form === "academic" ? character.learned.includes(spell.id)
    : character.prayers.some(prayer => prayer.id === spell.id);
  const shown = azureSpells.filter(spell => normal(spell.name).includes(normal(query.trim())) &&
    (!type || spell.type === type) && (known === "all" || knownSpell(spell) === (known === "known")));
  const entry = azureDescriptions[selected.id];
  const trial = difficulty => academicMagicTrial(
    { skills: { "Mágiahasználat (akadémikus)": character[form] } },
    { acquisitions: [] }, selected, difficulty).target;

  function update(next) {
    setCharacter(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { setMessage("A böngésző nem engedi a helyi mentést."); }
  }

  function openCast() {
    const prayer = form === "sacred" && character.prayers.find(item => item.id === selected.id);
    setResult(null);
    setSetup({ ...(prayer?.params ?? { units: 1, diameter: 1, minutes: 1, kilograms: 10,
      approvedEp: selected.ep.min ?? selected.ep.choices?.[0].amount, span: 20, protection: "hideg", phase: "fagyasztás", difficulty: "" }),
      mode: "auto", roll: "", confirmed: false });
  }

  const cost = setup && azureCost(selected, "academic", { ...setup, km });
  const target = trial(cost?.difficulty ?? selected.difficulty);
  const reservation = character.prayers.find(item => item.id === selected.id);
  const available = free + (form === "sacred" ? reservation?.ep ?? 0 : 0);
  const validEp = cost && cost.ep != null && cost.ep <= available && cost.ep <= character.release;
  const patch = change => setSetup(current => ({ ...current, ...change }));

  function cast(event) {
    event.preventDefault();
    if (!setup.confirmed || !validEp || target == null) return;
    if (form === "sacred" && !reservation) {
      update({ ...character, prayers: [...character.prayers, { id: selected.id, ep: cost.ep, params: setup }] });
      setMessage(`${selected.name}: az ima és az Ep-foglalás rögzítve.`);
      setSetup(null);
      return;
    }
    if (!knownSpell(selected) || (form === "sacred" && cost.ep !== reservation.ep)) return;
    const roll = setup.mode === "manual" ? Number(setup.roll)
      : setup.mode === "auto" ? 1 + Math.floor(Math.random() * 100) : null;
    const outcome = setup.mode === "km" && km ? "pending" : classifyAzureRoll(roll, target);
    if (!outcome) return;
    const notes = {
      pending: "A Mesélő dönt a létrejöttéről.",
      "critical-success": "A kedvező többlethatást a Mesélő határozza meg.",
      "critical-failure": "Kötelező Sorsdobás és Mesélői elbírálás.",
      backlash: "Spontán mágikus visszahatás. A hatást a Mesélő állapítja meg.",
      failure: "A hatás elmarad. A befektetett esszencia elvész.",
    };
    const awaiting = ["pending", "critical-success", "critical-failure", "backlash"].includes(outcome);
    const attempt = { id: crypto.randomUUID(), name: selected.name, spellId: selected.id, outcome, roll, target,
      form, date: new Date().toISOString(), ep: cost.ep, awaiting, note: notes[outcome],
      effect: outcome.endsWith("success") ? cost.effect || entry.text : null,
      duration: cost.duration || azureDuration(selected, setup, character[form]) };
    update({ ...character, ep: character.ep - (outcome === "pending" ? 0 : cost.ep),
      prayers: form === "sacred" ? character.prayers.filter(item => item.id !== selected.id) : character.prayers,
      log: [attempt, ...character.log] });
    setResult(attempt);
    setSetup(null);
  }

  function adjudicate(attempt, success) {
    if (!km || !attempt.awaiting || !decision.trim()) return;
    const next = { ...attempt, outcome: attempt.outcome === "pending" ? success ? "success" : "failure" : attempt.outcome, note: decision.trim(), awaiting: false,
      effect: attempt.outcome === "pending" && success ? azureDescriptions[attempt.spellId].text : attempt.effect };
    update({ ...character, ep: character.ep - (attempt.outcome === "pending" ? attempt.ep : 0),
      log: character.log.map(item => item.id === attempt.id ? next : item) });
    setDecision("");
    setResult(next);
  }

  return <div className="codex">
    <header className="banner">
      <div className="seal" aria-hidden="true">♒︎</div>
      <div><p className="eyebrow">KÁOSZ · VÍZMÁGIA</p><h1>Azúr kódex</h1></div>
      <dl className="resources">{[["Aktív Ep", character.ep], ["Felszabadítható Ep", character.release],
        ["Szabad Ep", free], ["Esszenciapajzs", character.shield]].map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </header>
    <nav aria-label="Kódex nézetek">
      {[["spells", "♒︎  Varázslatok"], ["book", "▤  Varázskönyv"], ["km", "✧  KM és napló"]].map(([id, label]) =>
        <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      <label>Mágiaforma <select value={form} onChange={event => { setForm(event.target.value); setSetup(null); }}>
        <option value="academic">Akadémikus</option><option value="sacred">Szakrális</option>
      </select></label>
    </nav>
    {message && <p className="notification" role="status">{message}</p>}
    {tab === "spells" ? <>
      <div className="filters">
        <input aria-label="Keresés" placeholder="Keresés a varázslatok között…" value={query} onChange={event => setQuery(event.target.value)} />
        <select aria-label="Varázslattípus" value={type} onChange={event => setType(event.target.value)}>
          <option value="">Minden típus</option>{spellType.map(value => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Ismertség" value={known} onChange={event => setKnown(event.target.value)}>
          <option value="all">Összes varázslat</option><option value="known">Ismert / kikért</option><option value="unknown">Többi varázslat</option>
        </select>
      </div>
      <main className="spread">
        <aside className="spell-list" aria-label="Varázslatlista">
          {shown.length === 0 && <p>Nincs találat.</p>}
          {shown.map(spell => <button key={spell.id} className="paper spell" aria-pressed={selected === spell} onClick={() => { select(spell); setResult(null); }}>
            <img src={art(spell)} alt="" /><span>{spell.name}<small>{knownSpell(spell) ? form === "academic" ? "Elsajátítva" : "Kikérve" : spell.type}</small></span>
          </button>)}
        </aside>
        <article className="paper detail" aria-label="Varázslat-adatlap">
          <div className="detail-title"><img src={art(selected)} alt="" /><div>
            <p className="eyebrow">AZÚR · ALAPKÖNYV {entry.page}. O.</p><h2>{selected.name}</h2><p>{selected.type}</p>
          </div></div>
          <dl className="facts">{[["Nehézség", selected.difficulty], ["Létrehozási esély", target == null ? "KM ellenőrzi" : `${target}%`],
            ["Esszenciaigény", costLabel(selected)], ["Erő", selected.power], ["Hatótáv", selected.range],
            ["Komponensek", components(selected)], ["Elmondási idő", selected.castTime], ["Hatóidő", selected.duration]]
            .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p>{entry.text}</p>
          <button className="primary" onClick={openCast} disabled={form === "academic" && !knownSpell(selected)}>
            {form === "sacred" && !reservation ? "Varázslat kikérése" : "Elvarázsol"}</button>
          {form === "academic" && !knownSpell(selected) && <p>A formula elsajátítása szükséges.</p>}
          {km && form === "academic" && !knownSpell(selected) && <button onClick={() => {
            update({ ...character, learned: [...character.learned, selected.id] });
            setMessage(`${selected.name}: a KM rögzítette az elsajátítást.`);
          }}>Elsajátítás rögzítése</button>}
          {result && <Result entry={result} />}
        </article>
      </main>
    </> : <main className="paper detail journal">
      <h2>{tab === "book" ? "Varázskönyv" : "Kalandmester és varázslási napló"}</h2>
      {tab === "book" ? <>
        <h3>Elsajátított formulák</h3><ul>{azureSpells.filter(spell => character.learned.includes(spell.id)).map(spell => <li key={spell.id}>{spell.name}</li>)}</ul>
        <h3>Kikért imák</h3><ul>{character.prayers.map(prayer => <li key={prayer.id}>{azureSpells.find(spell => spell.id === prayer.id)?.name} · {prayer.ep} Ep</li>)}</ul>
        <button onClick={() => update(character)}>Helyi mentés</button> <button onClick={() => { setCharacter(load()); setMessage("Helyi állapot visszatöltve."); }}>Visszatöltés</button>
      </> : <>
        <label><input type="checkbox" checked={km} onChange={event => setKm(event.target.checked)} /> KM-szerep a helyi tesztben</label>
        {character.log.length === 0 && <p>Még nincs rögzített varázslás.</p>}
        {character.log.map(attempt => <div key={attempt.id} className="log-entry">
          <Result entry={attempt} />
          {attempt.awaiting && km && <div className="adjudication">
            <input aria-label="KM következmény" placeholder="KM következmény" value={decision} onChange={event => setDecision(event.target.value)} />
            <button onClick={() => adjudicate(attempt, true)}>{attempt.outcome === "pending" ? "Siker jóváhagyása" : "Következmény rögzítése"}</button>
            {attempt.outcome === "pending" && <button onClick={() => adjudicate(attempt, false)}>Kudarc jóváhagyása</button>}
          </div>}
        </div>)}
      </>}
    </main>}
    <footer>Azúr kódex · Helyi tesztkarakter · KÁOSZ alapkönyv 191–196. o.</footer>
    {setup && <div className="overlay"><form className="paper cast" role="dialog" aria-modal="true" aria-labelledby="cast-title" onSubmit={cast}
      onKeyDown={event => { if (event.key === "Escape") setSetup(null); }}>
      <header><h2 id="cast-title">{form === "sacred" && !reservation ? "Ima" : "Varázslás"} – {selected.name}</h2>
        <button type="button" aria-label="Bezárás" onClick={() => setSetup(null)}>×</button></header>
      <div className="cast-body">
        <fieldset><legend>Kérsz kockadobást?</legend>
          {[["auto", "Automatikus"], ["manual", "Fizikai dobás"], ["km", "Dobás nélkül · KM"]].map(([id, label]) =>
            <label key={id}><input name="mode" type="radio" checked={setup.mode === id} disabled={id === "km" && !km} onChange={() => patch({ mode: id })} /> {label}</label>)}
          {setup.mode === "manual" && <label>Dobás (1–100, 100 = 00) <input type="number" min="1" max="100" required value={setup.roll} onChange={event => patch({ roll: event.target.value })} /></label>}
        </fieldset>
        <fieldset><legend>A varázslat feltételei</legend>
          <p>{components(selected)} · {selected.range} · {selected.castTime}</p>
          {units(selected) && <label>Mennyiség ({selected.ep.unit}) <input type="number" min="1" max={selected.ep.maxUnits ?? (selected.id.endsWith("hidegtol-melegtol") ? 10 : undefined)} value={setup.units} onChange={event => patch({ units: Number(event.target.value) })} /></label>}
          {selected.ep.kind === "approvedEp" && <label>{selected.ep.label} <input type="number" min={selected.ep.min} step={selected.ep.step} value={setup.approvedEp} onChange={event => patch({ approvedEp: Number(event.target.value) })} /></label>}
          {selected.ep.kind === "epChoice" && <label>Hatás <select value={setup.approvedEp} onChange={event => patch({ approvedEp: Number(event.target.value) })}>{selected.ep.choices.map(choice => <option key={choice.amount} value={choice.amount}>{choice.label}</option>)}</select></label>}
          {selected.id.endsWith(":orveny") && <><label>Átmérő (m) <input type="number" min="1" value={setup.diameter} onChange={event => patch({ diameter: Number(event.target.value) })} /></label>
            <label>Hatóidő (perc) <input type="number" min="1" value={setup.minutes} onChange={event => patch({ minutes: Number(event.target.value) })} /></label></>}
          {selected.id.endsWith(":jeghid") && <label>Híd mérete <select value={setup.span} onChange={event => patch({ span: Number(event.target.value) })}>
            <option value="20">20 × 3 méter</option><option value="40">40 × 2 méter</option><option value="60">60 × 1 méter</option></select></label>}
          {selected.id.endsWith(":oltalom-hidegtol-melegtol") && <label>Oltalom <select value={setup.protection} onChange={event => patch({ protection: event.target.value })}><option>hideg</option><option>meleg</option></select></label>}
          {selected.id.endsWith(":vizfagyasztas-olvasztas") && <label>Hatás <select value={setup.phase} onChange={event => patch({ phase: event.target.value })}><option>fagyasztás</option><option>olvasztás</option></select></label>}
          {selected.id.endsWith(":varazskulacs") && km && <label>KM által jóváhagyott nehézség <select value={setup.difficulty} onChange={event => patch({ difficulty: event.target.value })}><option value="">Válassz</option><option>3</option><option>4</option></select></label>}
          {selected.id.endsWith(":fagyasztas") && <label>Tömeg (kg) <input type="number" min="0.01" step="any" value={setup.kilograms} onChange={event => patch({ kilograms: Number(event.target.value) })} /></label>}
          <label><input type="checkbox" checked={setup.confirmed} onChange={event => patch({ confirmed: event.target.checked })} /> A szükséges feltételek teljesülnek.</label>
        </fieldset>
        <div className="cost"><strong>{cost.ep == null ? "Ellenőrzendő" : `${cost.ep} Ep`}</strong><span>{costLabel(selected)} · Célszám {target ?? "KM"}{cost.breakdown && ` · ${cost.breakdown.join(" + ")} Ep`}</span></div>
        {!validEp && <p>Kevés a szabad vagy felszabadítható Ep, illetve a költség ellenőrzendő.</p>}
        {target == null && <p>A varázslat nehézségét a KM-nek kell tisztáznia.</p>}
        <div className="actions"><button type="button" onClick={() => setSetup(null)}>Mégsem</button>
          <button className="primary" disabled={!setup.confirmed || !validEp || target == null}>{form === "sacred" && !reservation ? "Ima rögzítése" : "Varázslás indítása"}</button></div>
      </div>
    </form></div>}
  </div>;
}

createRoot(document.getElementById("azure-root")).render(<Codex />);
