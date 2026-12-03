import { approveCharacterOverrides } from "./characterOverrides.js";
import { useState } from "react";
import { DevotionPatron } from "./VallasValaszto.jsx";
import { devotionPatron, devotionError, devotionSkill } from "./elhivatottsag.js";
import { maxHealth } from "./eletero.js";
import { conditionalPrerequisites, devotionPrerequisiteMessage, learningMethods, skillPrerequisiteMessage, firstInvalidSkillChange, verifiedPrerequisites } from "./jartassagElofeltetelek.js";
import { cancelTraining, changeDevotionInPlay, committedJp, completeTraining, firstInvalidTrainingChange, serializeSkills, skillRows, trainingQuote } from "./jartassagFejlesztes.js";
import { categories, skillCatalog, skillEntry, skillMatches } from "./jartassagKatalogus.js";
import { baseSkillName, clarifySpecialization, genericSpecializations, hasWeaponFoundation, racialWeaponTraining, specialization, specializationLearningRank, specializationRefinementOptions, weaponTrainingRestriction } from "./jartassagSzakosodasok.js";
import { skillRequirement } from "./jpSzamitas.js";
import { readMagic } from "./magiaSzabalyok.js";
import "./Jartassagok.css";
import "./inventoryTables.css";

const blank = { level: 0, prices: [], note: "", training: null };
const ranks = Array.from({ length: 10 }, (_, index) => index + 1);
const count = new Intl.NumberFormat("hu");
const methods = {
  mentor: "Mentorral",
  practice: "Gyakorlással",
  "practice-foundation": "Önálló alapozás",
  "practice-after-mentor": "Gyakorlással, mentor által tanított alapokra",
};
const nav = [[1, "♙", "Általános"], [2, "⚔", "Jártasságok"], [4, "✧", "Mágia"], [3, "▣", "Felszerelés"], [5, "⚙", "Egyéb"]];

function SkillArt({ name }) {
  const { tile } = skillEntry(name);
  return <span className="kaosz-skill-art" aria-hidden="true"
    style={{ backgroundPosition: `${tile % 4 * 100 / 3}% ${Math.floor(tile / 4) * 100 / 3}%` }} />;
}

export default function Jartassagok({ character, onSave, onNavigate, editing = false, creation = false, children, kmMode = false, viewMemory, saveView }) {
  const [query, updateQuery] = useState(viewMemory?.skillQuery ?? "");
  function setQuery(value) {
    if (viewMemory) {
      viewMemory.skillQuery = value;
      saveView?.();
    }
    updateQuery(value);
  }
  const [category, setCategory] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("name");
  const [selected, select] = useState(null);
  const [target, setTarget] = useState(null);
  const [method, setMethod] = useState("mentor");
  const [patron, setPatron] = useState(null);
  const [panel, setPanel] = useState("");
  const catalogOpen = ["catalog", "filter", "devotion"].includes(panel);
  const [trainingOpen, setTrainingOpen] = useState(false);
  const [error, setError] = useState("");
  const rows = skillRows(character);
  const learned = Object.keys(rows).filter((name) => rows[name].level > 0);
  const pending = Object.keys(rows).filter((name) => rows[name].training);
  const candidate = selected?.name ?? skillCatalog[0];
  const row = rows[candidate] ?? blank;
  const entry = skillEntry(candidate);
  const rank = specializationLearningRank(candidate, row.level, character);
  const availableMethods = learningMethods(candidate, rank, row.foundation);
  const option = availableMethods.includes(method) ? method : "mentor";
  const quote = !genericSpecializations.has(candidate) && hasWeaponFoundation(character, specialization(candidate))
    ? trainingQuote(character, candidate, row.level, option) : null;
  const targetLevel = target ?? quote?.level ?? row.level;
  const prerequisite = quote ? skillPrerequisiteMessage(character.skills, candidate, quote.level, character) : "";
  const balance = character.jp ?? 0;
  const base = baseSkillName(candidate);
  const requirements = verifiedPrerequisites[base]?.skills ?? [];
  const alternatives = conditionalPrerequisites[candidate]?.alternatives ?? [];
  const raceRestriction = weaponTrainingRestriction(character, candidate);
  const additionProblem = creation ? "Karakteralkotásban az induló jártasságok választóját használd."
    : !editing ? "Új jártasság felvételéhez kapcsold be a Szerkesztést."
    : prerequisite || raceRestriction ||
      (genericSpecializations.has(candidate) ? "Előbb pontosítsd a jártasság szakosodását."
        : !hasWeaponFoundation(character, specialization(candidate)) ? "A fegyverszakosodás alapjártassága hiányzik."
        : !quote ? "Ehhez a jártassághoz nincs elérhető következő szint."
        : quote.cost > balance ? `A fejlesztéshez ${quote.cost} Jp kell, a rendelkezésre álló keret ${balance} Jp.`
        : targetLevel !== quote.level ? `A következő választható szint: ${quote.level}.` : "");
  const racialWeapon = racialWeaponTraining(character);
  const magic = readMagic(character);
  function compare(a, b) {
    const levels = (rows[b]?.level ?? 0) - (rows[a]?.level ?? 0);
    return (sort === "level" && levels) || a.localeCompare(b, "hu");
  }

  const results = [...new Set([...skillCatalog, ...learned])].filter((name) =>
    name !== devotionSkill && (!category || skillEntry(name).category === category) && skillMatches(name, query) &&
    (filter === "all" || (filter === "learned") === Boolean(rows[name]?.level))).sort(compare);

  function choose(name, list) {
    select(selected?.name === name && selected.list === list ? null : { name, list });
    setTrainingOpen(false);
    setMethod("mentor");
    setTarget(null);
    setError("");
    setPanel(list === "catalog" ? "catalog" : "");
  }

  function save(name, next, original = character) {
    const nextRows = { ...skillRows(original), [name]: next };
    const jp = balance + committedJp(rows) - committedJp(nextRows);
    const [skills, paid, byLevel, estimated, training, notes, foundations, sunk] = serializeSkills(nextRows);
    const nextCharacter = { ...original, skills, skillFoundations: foundations,
      skillEffectBaseline: character.skillEffectBaseline ?? character.skills ?? {} };
    const invalid = jp < 0 ? "A módosításhoz nincs elég Jp."
      : firstInvalidSkillChange(skills, original.skills, nextCharacter, original, {}, { retainAfterDevotionLoss: true })
        || firstInvalidTrainingChange(training, skills, nextCharacter, original)
        || (maxHealth(nextCharacter) < maxHealth(character) && character.currentFp > maxHealth(nextCharacter)
          ? "Előbb csökkentsd az aktuális életerőt az új maximumra." : "");
    if (invalid) { setError(invalid); return false; }
    onSave(character, skills, jp, paid, byLevel, estimated, training, notes, foundations, sunk, original);
    setError("");
    return true;
  }

  function refine(name, next) {
    if (!next || Object.hasOwn(rows, next)) return;
    const original = clarifySpecialization(character, name, next);
    if (original && save(next, skillRows(original)[next], original) && candidate === name) choose(next, selected.list);
  }

  function start(event) {
    event.preventDefault();
    if (additionProblem || row.training) { setError(additionProblem || "Ehhez a jártassághoz már tartozik egy képzés."); return; }
    const fields = new FormData(event.currentTarget);
    const mentor = Number(fields.get("mentor"));
    if (!fields.has("verified") || (option === "mentor" &&
      (!Number.isInteger(mentor) || mentor < quote.mentorLevel || mentor > 10))) {
      setError("Erősítsd meg a KM-ellenőrzést, és mentoros képzésnél add meg a megengedett mentorszintet.");
      return;
    }
    if (save(candidate, { ...row, training: {
      ...quote, method: option, ...(option === "mentor" && { mentor }),
    } })) setTrainingOpen(false);
  }

  function approveImmediate() {
    if (additionProblem || row.training) { setError(additionProblem || "Ehhez a jártassághoz már tartozik egy képzés."); return; }
    const next = completeTraining({ ...row, training: { ...quote, method: option, mentor: quote.mentorLevel } }, candidate);
    if (next.level !== quote.level) return;
    const skillApprovals = { ...character.skillApprovals, [candidate]: { source: "test", level: next.level } };
    if (save(candidate, next, { ...character, skillApprovals })) setTrainingOpen(false);
  }

  function overrideRank(event) {
    event.preventDefault();
    const level = Number(new FormData(event.currentTarget).get("rank"));
    if (!editing || !kmMode || !Number.isSafeInteger(level) || level < 0 || level === row.level) return;
    const original = approveCharacterOverrides(character, [{ field: candidate, before: row.level, after: level }]);
    if (!original) return;
    const [skills, paid, byLevel, estimated, training, notes, foundations, sunk] =
      serializeSkills({ ...rows, [candidate]: { ...row, level, training: null } });
    onSave(character, skills, balance, paid, byLevel, estimated, training, notes, foundations, sunk, original);
  }

  function approve(name) {
    const current = rows[name];
    const { training } = current;
    const restriction = skillPrerequisiteMessage(character.skills, name, training.level, character);
    if (restriction) { setError(restriction); return; }
    if (window.confirm("A Kalandmester igazolja, hogy a tanulás, a szükséges próba és minden előfeltétel teljesült?")) {
      const next = completeTraining(current, name);
      if (next === current) setError("A korábban rögzített fejlesztés szintje ellenőrzést igényel.");
      else if (save(name, next)) setTarget(null);
    }
  }

  function devotion(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const level = Number(fields.get("rank"));
    const approved = fields.has("approved");
    const updated = { ...character, ...devotionPatron(character, patron ?? magic.patron) };
    const invalid = devotionError(updated, level, approved);
    if (invalid) { setError(invalid); return; }
    const current = rows[devotionSkill] ?? blank;
    if (save(devotionSkill, changeDevotionInPlay(updated, current, level, approved), updated)) setPanel("catalog");
  }

  function toggle(name) {
    setPanel(panel === name ? "" : name);
    setError("");
  }

  const trainingDetails = selected && (
      <div className="kaosz-inset">
        <div className="kaosz-skill-title"><SkillArt name={candidate} /><div>
          <h3>{candidate} · {row.level}. szint</h3><span className="kaosz-tag">{categories[entry.category] ?? "Mentett jártasság"}</span>
          {entry.description && <p>{entry.description}</p>}
          <a className="kaosz-source" href="https://www.fantasycentrum.hu/old/CHERUBION/kaosz_szerepjatek.pdf#page=98" target="_blank" rel="noreferrer">Alapkönyvi leírás</a>
          {skillRequirement(candidate) && <small>Kapcsolódó főérték · {skillRequirement(candidate)[0]}</small>}
        </div></div>
        <p>Választott szint <strong>{targetLevel || "—"}</strong></p>
        <div className="kaosz-ranks" aria-label="Jártasságszint">
          {ranks.map((level) => <button key={level} type="button" aria-pressed={level === targetLevel}
            disabled={level !== quote?.level || Boolean(row.training) || Boolean(prerequisite)}
            onClick={() => setTarget(level)}>{level}</button>)}
        </div>
        <div className="kaosz-cost" aria-live="polite"><span>◈ Jp-költség <strong>{quote ? count.format(quote.cost) + " Jp" : "—"}</strong></span>
          <span>Aktuális Jp-egyenleg <strong>{count.format(balance)} Jp</strong></span></div>
        {(requirements.length > 0 || alternatives.length > 0 || raceRestriction) && <div className="kaosz-requirements">
          {requirements.length > 0 && <p>Előfeltételek · {requirements.join(", ")}</p>}
          {alternatives.length > 0 && <p>Választható előfeltétel · {alternatives.join(" / ")}</p>}
          {raceRestriction && <p>{raceRestriction}</p>}
        </div>}
        {additionProblem && <p role="status">{additionProblem}</p>}
        {row.training ? <p>Folyamatban · {row.training.level}. szint</p>
          : <button className="kaosz-add kaosz-active" disabled={Boolean(additionProblem)}
            onClick={() => setTrainingOpen(!trainingOpen)}>＋ Hozzáadás</button>}
        {quote && <label className="kaosz-method">Tanulás módja <select value={option} onChange={(event) => { setMethod(event.target.value); setTarget(null); }}>
          {availableMethods.map((key) => <option key={key} value={key}>{methods[key]}</option>)}
        </select></label>}
        {editing && kmMode && <form className="kaosz-form" onSubmit={overrideRank}><label>KM-szint<input key={candidate} name="rank" type="number" min="0" step="1" required defaultValue={row.level} /></label><button type="submit">Szint felülírása</button></form>}
        {editing && trainingOpen && quote && <form className="kaosz-form" onSubmit={start}>
          {option === "mentor" && <label>A mentor jártasságszintje<input name="mentor" type="number" min={quote.mentorLevel} max="10" required /></label>}
          <label><input name="verified" type="checkbox" required /> A Kalandmester ellenőrizte a tanulás feltételeit.</label>
          <button type="submit">Képzés indítása</button>
          <button type="button" onClick={approveImmediate}>KM jóváhagyása (TESZT)</button>
        </form>}
        {error && <p className="kaosz-notice" role="alert">{error}</p>}
        <p className="kaosz-notice">{row.training ? "A foglalt Jp elszámolása a képzés jóváhagyásakor zárul." :
          !quote ? "Ehhez a jártassághoz nincs elérhető új szint." :
          quote.cost > balance ? "A fejlesztéshez nincs elég Jp." : "A jártasság a képzés jóváhagyásakor kerül az elsajátítottak közé."}</p>
      </div>
  );

  return <section className="kaosz-skills" aria-label="Jártasságok">
    <header className="kaosz-crown">
      <button aria-label="Jártasságkatalógus" aria-expanded={catalogOpen} onClick={() => { setPanel(catalogOpen ? "" : "catalog"); setError(""); }}>▤</button>
      <h1>Jártasságok</h1>
      <button aria-label="Súgó" onClick={() => toggle("help")}>?</button>
    </header>
    {!creation && <section className="kaosz-inset kaosz-training-summary" aria-label="Jártasságfejlesztés">
      <h2>Jártasságfejlesztés</h2>
      <p>Aktuális Jp-egyenleg <strong>{count.format(balance)} Jp</strong></p>
      {!pending.length && <p>Nincs folyamatban lévő képzés.</p>}
      {pending.map((name) => <div className="kaosz-pending" key={name}><strong>{name} · {rows[name].training.level}. szint · Jóváhagyásra vár</strong>
        <button disabled={!editing} onClick={() => approve(name)}>KM-jóváhagyás</button>
        <button disabled={!editing} onClick={() => save(name, cancelTraining(rows[name]))}>Visszavonás</button>
      </div>)}
      {!selected && error && <p role="alert">{error}</p>}
    </section>}
    {panel === "help" && <p className="kaosz-inset">A szint kiválasztása előnézet. A Hozzáadás a Kalandmester ellenőrzésével indítja el a képzést és foglalja le a Jp-t. A jártasságszint a képzés jóváhagyásakor változik.</p>}
    {panel === "other" && <p className="kaosz-inset">Az Egyéb oldal a közös integráció során kapcsolható be.</p>}

    <button type="button" className="kaosz-add kaosz-active" disabled={!creation && !editing}
      aria-expanded={catalogOpen} aria-describedby={!creation && !editing ? "skill-edit-required" : undefined} onClick={() => {
        setQuery(""); setCategory(""); setFilter("new"); setPanel("catalog"); select(null);
      }}>+ Új jártasság</button>
    {!creation && !editing && <p id="skill-edit-required">Új jártasság felvételéhez kapcsold be a Szerkesztést.</p>}
    {!creation && catalogOpen && <>
    <button className="kaosz-devotion kaosz-active" onClick={() => { setPatron(null); setPanel(panel === "devotion" ? "catalog" : "devotion"); setError(""); }} aria-expanded={panel === "devotion"}>
      <span aria-hidden="true">✵</span><span><strong>Elhivatottság</strong>
        <small>{character.religion || magic.patron || "Istenség vagy papság"} · {rows[devotionSkill]?.level ?? 0}. szint</small>
      </span><span aria-hidden="true">›</span>
    </button>
    {panel === "devotion" && editing && <form className="kaosz-inset kaosz-form" onSubmit={devotion}>
      <DevotionPatron value={patron ?? magic.patron} original={magic.patron} onChange={setPatron} />
      <label>Elhivatottság szintje<input name="rank" type="number" min="0" max="10" required defaultValue={rows[devotionSkill]?.level ?? 0} /></label>
      <label><input name="approved" type="checkbox" required /> A Kalandmester jóváhagyta a szintet.</label>
      <button type="submit">Mentés</button>
    </form>}
    <div className="kaosz-categories" aria-label="Jártasságkategóriák">
      {[["", "Összes"], ...Object.entries(categories)].map(([id, label]) =>
        <button key={id} aria-pressed={category === id} onClick={() => { setCategory(id); setPanel("catalog"); }}>{label}</button>)}
    </div>
    <div className="kaosz-search">
      <label><span aria-hidden="true">⌕</span><input type="search" aria-label="Jártasság keresése" value={query}
        placeholder="Jártasság keresése…" onChange={(event) => { setQuery(event.target.value); setPanel("catalog"); }} /></label>
      <button aria-label="Keresés törlése" onClick={() => setQuery("")}>×</button>
      <button aria-expanded={panel === "filter"} onClick={() => { setPanel(panel === "filter" ? "catalog" : "filter"); setError(""); }}>⏷ Szűrő</button>
      <button aria-pressed={sort === "name"} onClick={() => setSort("name")}>Név ↑</button>
      <button aria-pressed={sort === "level"} onClick={() => setSort("level")}>Szint ↓</button>
    </div>
    {panel === "filter" && <label className="kaosz-inset kaosz-form">Elsajátítás állapota
      <select value={filter} onChange={(event) => { setFilter(event.target.value); setPanel("catalog"); }}>
        <option value="all">Összes</option><option value="learned">Elsajátított</option><option value="new">Még tanulható</option>
      </select>
    </label>}
    {panel === "catalog" && <div className="kaosz-inset kaosz-catalog" aria-label="Keresési találatok">
      {results.length ? results.map((name) =>
        <div className="kaosz-search-item" key={name}>
          <button aria-expanded={candidate === name && selected?.list === "catalog"} onClick={() => choose(name, "catalog")}>
            {name}{rows[name]?.level ? ` · ${rows[name].level}. szint` : ""}
          </button>
          {candidate === name && selected?.list === "catalog" && trainingDetails}
        </div>)
        : <p>Nincs találat.</p>}
    </div>}

    </>}

    {!creation && <section className="kaosz-learned">
      <header><h2>Elsajátított jártasságok</h2><span>Összesen {learned.length} jártasság</span></header>
      <div className="parchment-scroll skill-table" tabIndex={0} role="region" aria-label="Elsajátított jártasságok listája">
      <div className="kaosz-row parchment-heading" aria-hidden="true"><span>Jártasság</span><span>Szint</span><span>Fejlesztés</span><span className="table-note-heading">Megjegyzés</span></div>
      {learned.toSorted(compare).map((name) => {
        const item = rows[name];
        if (name === devotionSkill) return <div key={name} className="kaosz-item">
          <div className="kaosz-row">
            <span><SkillArt name={name} /><strong>Elhivatottság</strong></span>
            <span><b className="skill-rank">{item.level}</b><span className="table-sr">. szint</span></span>
            <span>—</span><span className="table-note" data-empty={!character.religion && !magic.patron}>{character.religion || magic.patron || "—"}</span>
          </div>
        </div>;
        const refinements = genericSpecializations.has(name)
          ? specializationRefinementOptions(character, name).filter((key) => !Object.hasOwn(rows, key)) : [];
        const devotionNotice = devotionPrerequisiteMessage(character.skills, name, item.level, character);
        const next = trainingQuote(character, name, item.level, "mentor");
        const total = item.prices.slice(0, item.level).reduce((sum, price) => sum + (price ?? 0), item.sunk ?? 0);
        return <div key={name} className="kaosz-item">
          <button type="button" className="kaosz-row" aria-expanded={candidate === name && selected?.list === "learned"} onClick={() => choose(name, "learned")}><span><SkillArt name={name} /><span><strong>{name}</strong>
            </span></span>
            <span><b className="skill-rank">{item.level}</b><span className="table-sr">. szint</span></span>
            <span>{item.training ? <b className="skill-training">⌛ {item.training.level}. szint</b> : next ? `→ ${next.level}. szint` : "—"}</span>
            <span className="table-note" data-empty={!item.note}>{item.note || "—"}</span>
          </button>
          {candidate === name && selected?.list === "learned" && <>
          {trainingDetails}
          <div className="kaosz-inset">
            <p>Befizetett Jp: {item.estimated ? "≈ " : ""}{count.format(total)} Jp</p>
            {item.note && <p>Megjegyzés: {item.note}</p>}
            {devotionNotice && <p>{devotionNotice}</p>}
            {editing && refinements.length > 0 && <label>Szakosodás pontosítása <select value="" onChange={(event) => refine(name, event.target.value)}>
              <option value="">Válassz szakosodást</option>
              {refinements.map((key) => <option key={key}>{key}</option>)}
            </select></label>}
            {editing && <form className="kaosz-note" onSubmit={(event) => {
              event.preventDefault();
              const note = new FormData(event.currentTarget).get("note").trim();
              save(name, { ...item, note });
            }}>
              <label>Megjegyzés <input name="note" maxLength={120} defaultValue={item.note} /></label>
              <button type="submit">Megjegyzés mentése</button>
            </form>}
          </div></>}
        </div>;
      })}
      </div>
      {racialWeapon && <p className="kaosz-inset">{racialWeapon.name} · Faji szakosodás · Támadás {racialWeapon.attack} · Védekezés {racialWeapon.defense}</p>}
      {!learned.length && !racialWeapon && <p className="kaosz-inset">Nincs elsajátított jártasság.</p>}
    </section>}
    {creation && (typeof children === "function" ? children({ catalogOpen }) : children)}
    {onNavigate && <nav className="kaosz-bottom" aria-label="Karakterlap oldalai">
      {nav.map(([page, icon, label]) => <button key={page} aria-current={page === 2 ? "page" : undefined}
        onClick={() => page === 5 ? toggle("other") : onNavigate(page)}><span aria-hidden="true">{icon}</span>{label}</button>)}
    </nav>}
  </section>;
}
