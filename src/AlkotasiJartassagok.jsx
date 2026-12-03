import { rememberViewValue } from "./teszt/useApplicationNavigation.js";
import { devotionSkill } from "./elhivatottsag.js";
import { DevotionPatron } from "./VallasValaszto.jsx";
import ElhivatottsagValaszto from "./ElhivatottsagValaszto.jsx";
import { Fragment, useState } from "react";
import { skillPrices } from "./jpSzamitas.js";
import { relatedAttribute } from "./jartassagFejlesztes.js";
import { creationSkillLimit, creationSkillNames, quoteCreationSkill } from "./alkotasiJartassagok.js";
import { skillEntry } from "./jartassagKatalogus.js";
import KepzesiCsomagValaszto from "./KepzesiCsomagValaszto.jsx";
import { academicUse, generalTheory, legacyTheoryNames, legacyTheoryRank } from "./teszt/academic.js";
import AkademikusKodexValaszto from "./AkademikusKodexValaszto.jsx";
import { artSkillName, genericSpecializations, racialWeaponTraining, specialization,
  specializationLearningRank, specializationRefinementOptions } from "./jartassagSzakosodasok.js";
import "./Jartassagok.css";

export default function AlkotasiJartassagok({ character, budget, costs, grants, racialGrants, trainingGrants, original, onChange, onClarify, onPackageChange, onAcademicCodex, onPatron, viewMemory, catalogOpen = true }) {
  const [expandedSkill, setExpandedSkill] = useState(null);
  const [pendingCodex, setPendingCodex] = useState(null);
  const [query, updateQuery] = useState(viewMemory?.creationSkillsQuery ?? "");
  const setQuery = rememberViewValue(viewMemory, "creationSkillsQuery", updateQuery);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(null);
  const search = query.trim().toLocaleLowerCase("hu");
  const racialWeapon = racialWeaponTraining(character);
  const choices = search ? creationSkillNames.filter((name) =>
    name.toLocaleLowerCase("hu").includes(search) &&
    !Object.hasOwn(character.skills, name) && !character.skillTraining?.[name] &&

    !(specialization(name)?.base === "Fegyverforgatás" && !specialization(name).branch &&
      racialWeapon?.id === specialization(name).id) &&
    !(character.skills.Művészet && character.race === "Elf" && character.subrace === "Erdei elf" &&
      name === artSkillName(character.racialSpecializations?.artGenre))) : [];
  const remaining = budget == null ? null : budget - costs.total;

  const acquired = Object.entries(character.skills).filter(([name, level]) => name !== devotionSkill || level > 0).sort(([a], [b]) => a.localeCompare(b, "hu"));
  const pendingLevels = pending && levelsFor(pending.name);
  const pendingQuote = pending && quoteCreationSkill(character, budget, pending.name, pending.level, original);

  function levelsFor(name, current) {
    const theoryFloor = name === generalTheory ? legacyTheoryRank(character.skills) + 1 : 1;
    const floor = Math.max(grants[name] ?? 0, specializationLearningRank(name, 0, character) + 1, theoryFloor);
    const ceiling = creationSkillLimit(character, name);
    return skillPrices(name).map((_, index) => index + 1)
      .filter((level) => level === current || (level >= floor && level <= ceiling));
  }

  function select(name) {
    setPending({ name, level: levelsFor(name)[0] ?? 1 });
    setQuery("");
    setMessage("");
  }

  function add() {
    if (Object.hasOwn(character.skills, pending.name)) {
      setMessage("Ez a jártasság már szerepel a felvett jártasságok között.");
      return;
    }
    const error = onChange(pending.name, pending.level);
    setMessage(error);
    if (!error) setPending(null);
  }

  function change(name, level, approved = false) {
    setMessage(onChange(name, level, approved));
  }

  return (
    <div className="creation-skills">
      <section className="skills-reference creation-skills-compact" aria-labelledby="creation-skills-title">
        <h2 id="creation-skills-title">Jártasságfejlesztés</h2>
        <p className="creation-skill-balance" aria-live="polite">Elkölthető Jp <strong>{remaining ?? "—"}</strong></p>
        {remaining == null && <p>Add meg a karakter életkorát és a hozzá tartozó pontkeretet.</p>}
        {remaining < 0 && <p role="alert">A jártasságok költsége meghaladja az induló Jp-keretet.</p>}
        {catalogOpen && <div className="kaosz-inset creation-catalog">
        <label htmlFor="creation-skill-search">Új jártasság keresése</label>
        <input id="creation-skill-search" type="search" value={query} disabled={remaining == null}
          onChange={(event) => { setQuery(event.target.value); setMessage(""); }} />
        {search && (choices.length ? <ul className="skills-results">
          {choices.map((name) => <li key={name}><button type="button" onClick={() => select(name)}>{name}</button></li>)}
        </ul> : <p>Nincs választható találat.</p>)}
        {pending && <section className="creation-skill-pending" aria-labelledby="pending-skill-title">
          <h3 id="pending-skill-title">Kiválasztva: {pending.name}</h3>
          <label>Választott szint
            <select value={pending.level} onChange={(event) => {
              setPending({ ...pending, level: Number(event.target.value) });
              setMessage("");
            }}>
              {(pendingLevels.length ? pendingLevels : [pending.level]).map((level) => <option key={level} value={level}>{level}. szint</option>)}
            </select>
          </label>
          <p aria-live="polite">Költség <strong>{pendingQuote.cost == null ? "—" : `${pendingQuote.cost} Jp`}</strong></p>
          {pendingQuote.error && <p role="status">{pendingQuote.error}</p>}
          <div className="creation-skill-controls">
            <button type="button" disabled={Boolean(pendingQuote.error)} onClick={add}>Hozzáadás</button>
            <button type="button" onClick={() => { setPending(null); setMessage(""); }}>Mégse</button>
          </div>
        </section>}
        </div>}
        {message && <p role="status">{message}</p>}
        <section className="kaosz-learned"><header><h2>Elsajátított jártasságok</h2><span>Összesen {acquired.length} jártasság</span></header>
        <div className="skills-reference-scroll parchment-scroll creation-skill-table" role="region" aria-label="Elsajátított jártasságok listája" tabIndex={0}>
          <table role="table">
            <thead role="rowgroup" className="parchment-heading"><tr role="row"><th scope="col" role="columnheader">Jártasság</th><th scope="col" role="columnheader">Szint</th><th scope="col" role="columnheader">Fejlesztés</th><th scope="col" role="columnheader" className="table-note-heading">Megjegyzés</th></tr></thead>
            <tbody role="rowgroup">
              {acquired.map(([name, level]) => {
                if (name === devotionSkill) return <tr key={name} role="row">
                  <th scope="row" role="rowheader">Elhivatottság</th>
                  <td role="cell" data-label="Szint"><b className="skill-rank">{level}</b></td>
                  <td role="cell" data-label="Fejlesztés">—</td>
                  <td role="cell" className="creation-skill-note" data-label="Megjegyzés">{character.religion || character.magic?.patron || "—"}</td>
                </tr>;
                const editable = creationSkillNames.includes(name) && !character.skillTraining?.[name];
                const item = specialization(name);
                const racial = character.racialSpecializations;
                const scope = name === "Művészet" && character.subrace === "Erdei elf" ? racial?.artGenre
                  : name === "Vadászat" && racial?.waterHunting ? "vízi vadászat"
                    : name === "Íjászat" && character.race === "Gennymanó" &&
                      racial?.weaponType !== "Közelharci fegyver" ? racial?.weaponType : item?.group;
                const refinements = genericSpecializations.has(name) ? specializationRefinementOptions(character, name) : [];
                return (
                <Fragment key={name}><tr role="row">
                  <th scope="row" role="rowheader"><button type="button" className="creation-skill-name" aria-expanded={expandedSkill === name}
                    onClick={() => { setExpandedSkill(expandedSkill === name ? null : name); setMessage(""); }}><span className="kaosz-skill-art" aria-hidden="true" style={{ backgroundPosition: `${skillEntry(name).tile % 4 * 100 / 3}% ${Math.floor(skillEntry(name).tile / 4) * 100 / 3}%` }} />{name}</button>
                    </th>
                  <td role="cell" data-label="Szint"><b className="skill-rank">{level}</b></td>
                  <td role="cell" data-label="Fejlesztés">{character.skillTraining?.[name] ? <b className="skill-training">⌛ {character.skillTraining[name].level}. szint</b>
                    : editable && levelsFor(name, level).includes(level + 1) ? `→ ${level + 1}. szint` : "—"}</td>
                  <td role="cell" className="creation-skill-note" data-label="Megjegyzés">{character.skillNotes?.[name] || "—"}</td>
                </tr>
                {expandedSkill === name && <tr className="creation-skill-expanded"><td colSpan={4}>
                  <div className="creation-skill-details">{scope && <small> ({scope})</small>}
                    {relatedAttribute(name) && <small>{relatedAttribute(name)}</small>}
                    {legacyTheoryNames.has(name) && <small>Korábbi Mágiaelmélet-rekord</small>}
                    {name === academicUse && <AkademikusKodexValaszto specialization={pendingCodex === null ? character.magic?.academicSpecialization : { codex: pendingCodex }}
                      onChange={codex => setPendingCodex(codex || "")} />}
                    {name === academicUse && pendingCodex !== null && <button type="button" onClick={() => {
                      onAcademicCodex(pendingCodex);
                      setPendingCodex(null);
                    }}>KM jóváhagyása (TESZT)</button>}
                    {racialGrants[name] && <small>Faji jártasság · {racialGrants[name]}. szint</small>}
                    {trainingGrants[name] && <small>Képzési csomag · {trainingGrants[name]}. szint</small>}
                    {character.skillTraining?.[name] && <small>Folyamatban</small>}
                    {refinements.length > 0 && <select value="" aria-label={`${name} szakosodás pontosítása`}
                      onChange={(event) => setMessage(onClarify(name, event.target.value))}>
                      <option value="">Szakosodás pontosítása</option>
                      {refinements.map((key) => <option key={key}>{key}</option>)}
                    </select>}
                    <p>Kifizetett Jp: {costs.skillJpPaid[name] ?? "—"}{costs.estimatedSkillJp.includes(name) && <small>Hiányos előzmény</small>}</p>
                  </div>
                  {editable ? <div className="creation-skill-controls">
                    <label>Jártasságszint <select aria-label={`${name} szintje`} value={level}
                      onChange={event => change(name, Number(event.target.value))}>
                      {levelsFor(name, level).map(option => <option key={option}>{option}</option>)}
                    </select></label>
                    {!grants[name] && <button type="button" aria-label={`${name} törlése`} onClick={() => change(name, 0)}>×</button>}
                  </div> : <p>{character.skillTraining?.[name] ? "A folyamatban lévő képzés miatt itt nem módosítható." : "Ennek a jártasságnak a szintje nem módosítható a karakteralkotásban."}</p>}
                </td></tr>}</Fragment>
              ); })}
              {racialWeapon && <tr role="row"><th scope="row" role="rowheader">{racialWeapon.name}<small>Rátermettség · Faji szakosodás</small></th>
                <td role="cell" data-label="Szint">Támadás {racialWeapon.attack} · Védekezés {racialWeapon.defense}</td><td role="cell" colSpan={2}>{costs.specializationJp} Jp</td></tr>}
              {!racialWeapon && !acquired.length && <tr role="row"><td role="cell" colSpan={4}>Nincs felvett jártasság.</td></tr>}
            </tbody>
          </table>
        </div>
        </section>
        {catalogOpen && remaining != null && <section className="creation-devotion" aria-label="Elhivatottság">
          <DevotionPatron value={character.religion} original={original?.religion || original?.magic?.patron} onChange={onPatron} />
          <ElhivatottsagValaszto creation level={character.skills[devotionSkill] ?? 0}
            maximum={creationSkillLimit(character, devotionSkill)} onChange={(level, approved) => change(devotionSkill, level, approved)} />
        </section>}
        {catalogOpen && <KepzesiCsomagValaszto character={character} onChange={onPackageChange} />}
      </section>
    </div>
  );
}
