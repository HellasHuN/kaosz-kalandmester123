import { useId, useState } from "react";
import { BookOpen, Cloud, Search, Wind } from "lucide-react";
import { availableMagicEp, magicLimits, readMagic, spellAccess } from "../magiaSzabalyok.js";
import { readPercentileRoll, rollDie } from "../teszt/dice.js";
import { airPreview, castAirSpell, requestAirSpell, resolveAirReview } from "./casting.js";
import { airSpells } from "./rules.js";
import "./codex.css";

const fold = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("hu");
const types = [...new Set(airSpells.map(spell => spell.type))].sort((a, b) => a.localeCompare(b, "hu"));
const valueText = value => value == null ? "Nincs rögzítve" : value;
const outcomes = {
  "success": "Sikeres varázslás", "critical-success": "Abszolút siker",
  "failure": "Sikertelen varázslás", "critical-failure": "Katasztrofális rontás",
  "backlash": "Mágikus visszahatás", "pending": "KM-elbírálásra vár",
};
const isSuccess = entry => ["success", "critical-success"].includes(entry.outcome);

function ReviewForm({ entry, updateCharacter }) {
  const [consequence, setConsequence] = useState("");
  const [success, setSuccess] = useState(false);
  return <form onSubmit={event => {
    event.preventDefault();
    updateCharacter(current => resolveAirReview(current, entry.id, { success, consequence }));
  }}>
    {entry.outcome === "pending" && <label><input type="checkbox" checked={success}
      onChange={event => setSuccess(event.target.checked)} /> Sikeres létrehozás</label>}
    <label>Következmény <input value={consequence} onChange={event => setConsequence(event.target.value)} required maxLength={1000} /></label>
    <button type="submit">KM-döntés mentése</button>
  </form>;
}

function SpellArt({ spell, className }) {
  return <img alt="" className={`air-art ${className ?? ""}`} src={`${import.meta.env.BASE_URL}magic-alabastrom/${spell.id.slice(9)}.webp`} />;
}

function SpellDetails({ spell, trial, onCast }) {
  const listedCost = spell.ep.label ?? `${spell.ep.amount}${spell.ep.unit ? " / " + spell.ep.unit : ""}`;
  return <article className="air-paper air-details">
    <SpellArt spell={spell} className="air-portrait" />
    <h2>{spell.name}</h2>
    <p>{spell.effect}</p>
    <dl>
      <dt>Típus</dt><dd>{spell.type}</dd>
      <dt>Nehézség</dt><dd>{spell.difficulty}</dd>
      <dt>Létrehozási esély</dt><dd>{trial == null ? "—" : `${Math.min(99, Math.max(1, trial))}%`}</dd>
      <dt>Esszenciaigény</dt><dd>{listedCost} Ep</dd>
      <dt>Erő</dt><dd>{spell.power}</dd>
      <dt>Hatótávolság</dt><dd>{spell.range}</dd>
      <dt>Komponensek</dt><dd>{spell.components}</dd>
      <dt>Elmondási idő</dt><dd>{spell.castTime}</dd>
      <dt>Hatóidő</dt><dd>{spell.duration}</dd>
    </dl>
    <small>KÁOSZ Szerepjáték, {spell.page}. oldal</small>
    <button className="air-primary" type="button" onClick={onCast}>Elvarázsol</button>
  </article>;
}

function CastForm({ spell, character, form, onSubmit, onRequest, onClose }) {
  const [value, setValue] = useState(1);
  const [self, setSelf] = useState(true);
  const [kg, setKg] = useState("");
  const [roll, setRoll] = useState("auto");
  const [manual, setManual] = useState("");
  const [confirmed, confirm] = useState(false);
  const id = useId();
  const target = { self, kg: Number(kg) };
  const { cost, readiness, trial } = airPreview(character, spell, form, value, target, confirmed);
  const ready = readiness.state === "ready" && cost != null && (roll === "none" || trial.target != null)
    && (roll !== "manual" || Number.isFinite(readPercentileRoll(manual)));
  return <dialog className="air-dialog" ref={node => {
    if (node && !node.open) node.showModal();
  }} aria-labelledby={id} onCancel={onClose}>
    <form className="air-paper" onSubmit={event => {
      event.preventDefault();
      if (ready) onSubmit({ form, value, target, conditionsConfirmed: confirmed },
        roll === "manual" ? readPercentileRoll(manual) : roll === "auto" ? rollDie(100) : null);
    }}>
      <header><h2 id={id}>Varázslás – {spell.name}</h2><button type="button" aria-label="Bezárás" onClick={onClose}>×</button></header>
      <fieldset>
        <legend>Kockadobás</legend>
        <label><input type="radio" name={id} checked={roll === "auto"} onChange={() => setRoll("auto")} /> Automatikus</label>
        <label><input type="radio" name={id} checked={roll === "manual"} onChange={() => setRoll("manual")} /> Kézi</label>
        <label><input type="radio" name={id} checked={roll === "none"} onChange={() => setRoll("none")} /> Dobás nélkül</label>
      </fieldset>
      {roll === "manual" && <label>Dobott érték <input inputMode="numeric" maxLength={3} placeholder="01–100 vagy 00" value={manual} onChange={event => setManual(event.target.value)} required /></label>}
      {roll === "none" && <p>A dobás nélküli kísérlethez KM-eljárás szükséges.</p>}
      {spell.input && <label>{spell.input.label}
        {spell.input.choices
          ? <select aria-label={spell.input.label} value={value} onChange={event => setValue(Number(event.target.value))}><option value="1">1 óra</option><option value="2">3 óra</option></select>
          : <input type="number" min="1" max={spell.input.max} value={Number.isNaN(value) ? "" : value}
              onChange={event => setValue(event.target.valueAsNumber)} required />}
      </label>}
      {spell.ep.kind === "flight" && <>
        <label>Célpont <select value={String(self)} onChange={event => setSelf(event.target.value === "true")}><option value="true">Önmaga</option><option value="false">Másik lény</option></select></label>
        {!self && <label>Bruttó tömeg (kg) <input type="number" min="1" max="200" required value={kg} onChange={event => setKg(event.target.value)} /></label>}
      </>}
      <p><strong>Számított esszenciaköltség</strong> {cost == null ? "—" : `${cost} Ep`}</p>
      {spell.input?.base && <p>Alap {spell.input.base} Ep · Többlet {cost == null ? "—" : `${cost - spell.input.base} Ep`}</p>}
      <p>Komponensek: {spell.components}{trial.componentFree && " · Kódexspecializációs kedvezmény"}</p>
      <p>{spell.effect}</p>
      <label><input type="checkbox" checked={confirmed} onChange={event => confirm(event.target.checked)} /> A komponenseket és a helyzeti feltételeket ellenőriztem.</label>
      {readiness.reasons.length > 0 && <p role="status">{readiness.reasons.join(" ")}</p>}
      <footer>
        <button type="button" onClick={onClose}>Mégsem</button>
        {form === "sacred" && readiness.state === "pending"
          ? <button className="air-primary" type="button" disabled={cost == null} onClick={() => onRequest(value, target)}>Ima és kikérés rögzítése</button>
          : <button className="air-primary" disabled={!ready}>Varázslás indítása</button>}
      </footer>
    </form>
  </dialog>;
}

export default function AlabastromCodex({ character, updateCharacter, canAdjudicate = false }) {
  const [selected, select] = useState(airSpells[0].id);
  const [query, search] = useState("");
  const [type, filter] = useState("");
  const [known, filterKnown] = useState("");
  const [form, setForm] = useState("academic");
  const [book, setBook] = useState(false);
  const [casting, setCasting] = useState(false);
  const [lastId, setLastId] = useState(null);
  const magic = readMagic(character);
  const limits = magicLimits(character);
  const knows = spell => spellAccess(character, magic, spell, form).recorded;
  const visible = airSpells.filter(spell => fold(spell.name).includes(fold(query.trim())) &&
    (!type || type === spell.type) && (!known || knows(spell) === (known === "known")));
  const spell = visible.find(entry => entry.id === selected) ?? visible[0];
  const history = (magic.airCastingLog ?? []).filter(entry => airSpells.some(item => item.id === entry.spellId));
  const result = history.find(entry => entry.id === lastId);
  const trial = spell && airPreview(character, spell, form, 1, { self: true }, false).trial.target;

  return <section className="air-codex" aria-label="Alabástrom kódex">
    <header className="air-mast"><Wind /><div><h1>Alabástrom kódex</h1><span>Légmágia</span></div></header>
    <dl className="air-stats">
      <div><dt>Aktív Ep</dt><dd>{valueText(magic.activeEp)}</dd></div>
      <div><dt>Felszabadítható Ep</dt><dd>{limits.release}</dd></div>
      <div><dt>Szabad Ep</dt><dd>{valueText(availableMagicEp(character, magic))}</dd></div>
      <div><dt>Esszenciapajzs</dt><dd>{valueText(magic.shield)}</dd></div>
    </dl>
    <nav className="air-tabs" aria-label="A kódex nézetei">
      <button type="button" aria-pressed={!book} onClick={() => setBook(false)}><Cloud /> Varázslatok</button>
      <button type="button" aria-pressed={book} onClick={() => setBook(true)}><BookOpen /> Varázskönyv</button>
      <label>Mágiaforma <select value={form} onChange={event => setForm(event.target.value)}>
        <option value="academic">Akadémikus</option><option value="sacred">Szakrális</option>
      </select></label>
    </nav>
    {book ? <section className="air-paper air-book">
      <h2>{form === "sacred" ? "Kikért varázslatok" : "Elsajátított varázslatok"}</h2>
      <ul>{airSpells.filter(knows).map(item => <li key={item.id}><button type="button" onClick={() => {
        search(""); filter(""); filterKnown(""); select(item.id); setBook(false);
      }}>{item.name}</button></li>)}</ul>
      <h2>Korábbi varázslások</h2>
      {history.length ? <ol>{history.toReversed().map(entry => <li key={entry.id}>
        {entry.spellName} · {outcomes[entry.outcome]} · {entry.cost} Ep{entry.status === "pending" && " · KM-elbírálás függőben"}
        {entry.consequence && <p>{entry.consequence}</p>}
        {canAdjudicate && entry.status === "pending" && <ReviewForm entry={entry} updateCharacter={updateCharacter} />}
      </li>)}</ol> : <p>A napló még üres.</p>}
    </section> : <>
      <div className="air-filters">
        <label><Search /><input aria-label="Név szerinti keresés" placeholder="Keresés a varázslatok között…" value={query} onChange={event => search(event.target.value)} /></label>
        <select aria-label="Típus" value={type} onChange={event => filter(event.target.value)}><option value="">Összes típus</option>{types.map(item => <option key={item}>{item}</option>)}</select>
        <select aria-label="Ismeret állapota" value={known} onChange={event => filterKnown(event.target.value)}><option value="">Összes varázslat</option><option value="known">Rögzített</option><option value="unknown">Nincs rögzítve</option></select>
      </div>
      <div className="air-layout">
        <ul className="air-spells">{visible.map(item => <li key={item.id}><button className="air-paper" type="button" aria-pressed={spell?.id === item.id} onClick={() => { select(item.id); setLastId(null); }}>
          <SpellArt spell={item} /><span>{item.name}<small>{knows(item) ? "Rögzített" : "Nincs rögzítve"}</small></span>
        </button></li>)}</ul>
        {spell ? <div>
          {result && <section role="status" className={`air-result ${isSuccess(result) ? "air-success" : result.status === "pending" ? "air-pending" : "air-failure"}`}>
            <h2>{outcomes[result.outcome]}</h2><p>{result.spellName} · {result.cost} Ep</p>
            {result.roll != null && <p>Dobás: {result.roll} · Célszám: {result.targetNumber}</p>}
            {isSuccess(result) && <p>{spell.effect} Hatóidő: {result.duration}.</p>}
            {result.status === "pending" && <p>KM-elbírálás függőben.</p>}
          </section>}
          <SpellDetails spell={spell} trial={trial} onCast={() => setCasting(true)} />
        </div> : <p className="air-paper air-book" role="status">Nincs a szűrésnek megfelelő varázslat.</p>}
      </div>
    </>}
    {casting && spell && <CastForm key={spell.id} spell={spell} character={character} form={form}
      onClose={() => setCasting(false)} onRequest={(value, target) => {
        updateCharacter(current => requestAirSpell(current, spell, value, target));
      }} onSubmit={(params, roll) => {
        const attempt = { id: crypto.randomUUID(), recordedAt: new Date().toISOString(), roll };
        updateCharacter(current => castAirSpell(current, spell, params, attempt));
        setLastId(attempt.id);
        setCasting(false);
      }} />}
  </section>;
}
