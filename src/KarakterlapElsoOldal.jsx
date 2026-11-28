import { useRef, useState } from "react";
import { maxHealth, woundLevel } from "./eletero";
import { attributes, characterStats, effectiveAttribute } from "./karakterFoeertekek";
import { skillAttributeBonuses } from "./jartassagVisszahatasok";
import { magicLimits, readMagic } from "./magiaSzabalyok";
import "./KarakterlapElsoOldal.css";

const profileFields = [
  ["birthplace", "Származási hely", "⌂"],
  ["religion", "Vallás", "✛"],
  ["socialStatus", "Társadalmi helyzet", "⚑"],
  ["origin", "Származás", "❦"],
  ["height", "Magasság", "↕", "cm"],
  ["weight", "Testsúly", "♟", "kg"],
  ["hairColor", "Hajszín", "♛"],
  ["eyeColor", "Szemszín", "◉"],
  ["distinguishingMarks", "Különleges jegyek", "⫽"],
];

const statRows = [
  [1, "💪", "➶", "◎", "ember"],
  [0, "☄", "✊", "⛨", "green"],
  [2, "🧠", "📖", "♧", "blue"],
  [3, "♨", "✷", "⛨", "purple"],
  [4, "◉", "◉", "⟐", "amber"],
];

const tabs = [
  [1, "♟", "Általános"],
  [2, "⚔", "Jártasságok"],
  [4, "📖", "Mágia"],
  [3, "♜", "Felszerelés"],
  [5, "💬", "Chat"],
];

const iconPaths = {
  "📖": "M12 5C8 2 4 2 1 3v16c4-1 7-1 11 2 4-3 7-3 11-2V3c-3-1-7-1-11 2Zm0 0v12m-8-9c2-.3 4 .1 5 1m-5 3c2-.3 4 .1 5 1m6-4c1-.9 3-1.3 5-1m-5 5c1-.9 3-1.3 5-1",
  "⚙": "m10 2-.8 3.1-2 .9-2.9-1.6-2 3.4 2.3 2.3v3.8l-2.3 2.3 2 3.4 2.9-1.6 2 .9L10 22h4l.8-3.1 2-.9 2.9 1.6 2-3.4-2.3-2.3v-3.8l2.3-2.3-2-3.4-2.9 1.6-2-.9L14 2Zm6 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z",
  "🔔": "M9 20h6l-1.4 2h-3.2L9 20Zm3-18c1 0 1.7.7 1.7 1.8 3 .7 4.8 3.4 4.8 6.7v3.2l2 3.2v1.3h-17v-1.3l2-3.2v-3.2c0-3.3 1.8-6 4.8-6.7C10.3 2.7 11 2 12 2Z",
  "♟": "M12 2a4.4 4.4 0 0 1 4.4 4.7c0 3.2-2 5.5-4.4 5.5S7.6 9.9 7.6 6.7A4.4 4.4 0 0 1 12 2Zm-2 13 2 3 2-3c4 .7 6.1 3.1 6.8 6.5H3.2c.7-3.4 2.8-5.8 6.8-6.5Z",
  "♜": "M9 2h6l2 3h2l2 4 1 12H2L3 9l2-4h2Zm1 3h4l-1-1h-2ZM5 9l1 5h12l1-5Zm2 8v2h10v-2Z",
  "💬": "M19 4H5a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h2v3l5-3h7a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3Zm-12 6a1.3 1.3 0 1 1 0 2.6A1.3 1.3 0 0 1 7 10Zm5 0a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6Zm5 0a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6Z",
  "♨": "M12 1c1 5-4 6-3 11 2-1 3-3 4-5 1 4 7 6 7 11a8 8 0 0 1-16 0c0-4 4-7 4-10 1 1 1 3 1 4-2-5 1-9 3-11Zm1 12c0 2-4 4-4 7 0 1.3 1.3 2 3 2s3-.8 3-2c0-2-2-4-2-7Z",
  "⛨": "M12 2c3 3 6 3 9 3v6c0 5-3 8-9 11-6-3-9-6-9-11V5c3 0 6 0 9-3Zm0 3c-2.5 2-5 2-7 2v4c0 4 2.4 6.5 7 8.8 4.6-2.3 7-4.8 7-8.8V7c-2 0-4.5 0-7-2Zm0 2.4 1.4 3.5 3.5 1.4-3.5 1.4L12 17l-1.4-3.3-3.5-1.4 3.5-1.4Z",
  "◉": "M12 4c5 0 8.3 4.7 12 8-3.7 3.3-7 8-12 8S3.7 15.3 0 12c3.7-3.3 7-8 12-8Zm0 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6Z",
  "✎": "m16 2 6 6-3 3-6-6Zm-4 4 6 6-9 9-7 1 1-7Zm-7 10-.6 3.6L8 19Z",
};

function Icon({ children }) {
  const path = iconPaths[children];
  return <span className="general-icon" aria-hidden="true">{path
    ? <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" focusable="false">
      <path d={path} />
    </svg>
    : children}</span>;
}

function Field({ label, value, icon }) {
  return <div className="general-field">
    {icon && <Icon>{icon}</Icon>}
    <div><dt>{label}</dt><dd>{value || "—"}</dd></div>
  </div>;
}

function TraitList({ title, items, values, icon, tone }) {
  return <details className={`general-frame general-traits ${tone}`}>
    <summary><Icon>{icon}</Icon>{title} ({items.length})</summary>
    {items.length ? <ul>{items.map((name, index) => (
      <li key={`${name}-${index}`}>{name}{values?.[name] != null && values[name] !== ""
        ? <span> · {String(values[name])}</span> : null}</li>
    ))}</ul> : <p>Nincs rögzítve.</p>}
  </details>;
}

export default function KarakterlapElsoOldal({
  character, onChangeHealth, onOpenPage, onLibrary, onHome, onSaveProfile, saveBlocked,
}) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const notifications = useRef(null);
  const editor = useRef(null);
  const editButton = useRef(null);
  const maximum = maxHealth(character);
  const current = character.currentFp ?? maximum;
  const wounds = woundLevel(current, maximum);
  const magic = readMagic(character);
  const limits = magicLimits(character);
  const stats = { ...character, stats: character.stats && characterStats(character) };
  const bonuses = skillAttributeBonuses(stats);
  const age = character.age ? `${character.age} év` : "";
  const origin = character.ancestry?.parents?.map((parent) => parent?.race).filter(Boolean).join(" / ");
  const profile = character.profile ?? {};
  const formValues = Object.fromEntries(profileFields.map(([key]) => [key, String(profile[key] ?? character[key] ?? "")]));
  formValues.name = character.name;
  formValues.religion = character.religion ?? magic.patron ?? "";
  const genderIcon = { Férfi: "♂", Nő: "♀" }[character.gender] ?? "◈";
  const primary = [
    ["Név", character.name], ["Faj", character.race], ["Életkor", age], ["Nem", character.gender],
  ];

  function startEdit() {
    setError("");
    setDraft(formValues);
    requestAnimationFrame(() => editor.current?.querySelector("input")?.focus());
  }

  function closeEdit() {
    setDraft(null);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  function save(event) {
    event.preventDefault();
    if (!draft.name.trim()) {
      setError("Add meg a karakter nevét.");
      return;
    }
    const edits = Object.fromEntries(Object.entries(draft)
      .filter(([key, value]) => value.trim() !== formValues[key].trim())
      .map(([key, value]) => [key, value.trim()]));
    if (Object.keys(edits).length) {
      const { name, religion, ...profilePatch } = edits;
      onSaveProfile({
        ...(name !== undefined && { name }),
        ...(religion !== undefined && { religion }),
        ...(Object.keys(profilePatch).length && { profile: profilePatch }),
      });
    }
    closeEdit();
  }

  return <article className="general-sheet" aria-labelledby="general-title">
    <header className="general-hero">
      {profile.portraitUrl && <img className="general-portrait" src={profile.portraitUrl} alt="" />}
      <div className="general-top">
        <button className="general-frame general-tool" type="button" onClick={onLibrary} aria-label="Mentett karakterek"><Icon>📖</Icon></button>
        <h1 className="general-frame general-title" id="general-title"><span aria-hidden="true">❧</span>Karakterlap<span aria-hidden="true">❧</span></h1>
        <button className="general-frame general-tool general-gear" type="button" onClick={() => dialog.current.showModal()} aria-label="Karakterlap menü"><Icon>⚙</Icon></button>
      </div>
      <button className="general-frame general-bell" type="button" onClick={() => notifications.current.showModal()}
        aria-label={saveBlocked ? "Értesítések, 1 figyelmeztetés" : "Értesítések"}>
        <Icon>🔔</Icon>{saveBlocked && <span className="general-badge" aria-hidden="true">1</span>}
      </button>
      <div className="general-frame general-ribbon"><span aria-hidden="true">✦</span> Általános <span aria-hidden="true">✦</span></div>
      <div className="general-identity">
        <h2>{character.name}</h2>
        <div><span><Icon>⛨</Icon>{character.race || "—"}</span><span><Icon>{genderIcon}</Icon>{character.gender || "—"}</span>
          <span><Icon>⌛</Icon>{character.age ? `${character.age} éves` : "—"}</span></div>
      </div>
    </header>

    <section className="general-stats" aria-label="Főértékek">
      {statRows.map(([index, icon, activeIcon, passiveIcon, tone]) => {
        const [label, active, passive] = attributes[index];
        return <div className="general-stat-row" key={label}>
          <div className="general-frame general-stat-main">
            <span className={`general-stat-medal ${tone}`}><Icon>{icon}</Icon></span>
            <strong>{label}</strong>
            <output className="general-frame">{effectiveAttribute(stats, index, 0, bonuses) ?? "—"}</output>
          </div>
          <div className="general-frame general-stat-parts">
            <span><Icon>{activeIcon}</Icon><span>{active}<b>{effectiveAttribute(stats, index, 1, bonuses) ?? "—"}</b></span></span>
            <span><Icon>{passiveIcon}</Icon><span>{passive}<b>{effectiveAttribute(stats, index, -1, bonuses) ?? "—"}</b></span></span>
          </div>
        </div>;
      })}
    </section>

    <section className="general-frame general-health" aria-labelledby="general-health-title">
      <div className="general-health-top">
        <h2 id="general-health-title"><Icon>♥</Icon> Életerő (ÉP)</h2>
        <button className="general-frame general-minus" type="button" disabled={current <= 0 || current > maximum}
          aria-label="Életerő csökkentése" onClick={() => onChangeHealth(-1)}>−</button>
        <output className="general-frame" aria-live="polite">{current} / {maximum} ÉP</output>
        <button className="general-frame general-plus" type="button" disabled={current >= maximum}
          aria-label="Életerő növelése" onClick={() => onChangeHealth(1)}>+</button>
      </div>
      <div className="general-wounds">
        <span>Sebszint: {wounds ?? "—"} / 10</span>
        <ol aria-label="Sebszint-skála">
          {Array.from({ length: 10 }, (_, index) => index + 1).map((level) =>
            <li key={level} className={level <= wounds ? "reached" : undefined} aria-current={level === wounds ? "step" : undefined}>{level}</li>)}
        </ol>
      </div>
    </section>

    <section className="general-resources" aria-label="Esszencia">
      <div className="general-frame"><Icon>♨</Icon><div>Aktuális aktív Ep<output>{magic.activeEp ?? "—"} / {limits.activeEp}</output></div></div>
      <div className="general-frame"><Icon>◎</Icon><div>Felszabadítható<output>{limits.release} Ep</output></div></div>
      <div className="general-frame"><Icon>⛨</Icon><div>Aktuális esszenciapajzs<output>{magic.shield ?? "—"} / {limits.shield}</output></div></div>
    </section>

    <details className="general-frame general-profile" open>
      <summary><Icon>♟</Icon>Karakter adatai</summary>
      <dl className="general-frame general-primary">
        {primary.map(([label, value]) => <Field key={label} label={label} value={value} />)}
      </dl>
      <div className="general-details">
        {[profileFields.slice(0, 4), profileFields.slice(4)].map((group) => <dl key={group[0][0]} className="general-frame">
          {group.map(([key, label, icon, unit]) => {
            const value = key === "religion" ? character.religion ?? magic.patron
              : key === "origin" ? profile.origin || origin : profile[key] ?? character[key];
            return <Field key={key} label={label} icon={icon}
              value={value && unit ? `${value} ${unit}` : value} />;
          })}
        </dl>)}
      </div>
    </details>

    <div className="general-trait-grid">
      <TraitList title="Előnyök" items={character.advantages ?? []} values={character.traitValues} icon="❦" tone="positive" />
      <TraitList title="Hátrányok" items={character.disadvantages ?? []} values={character.traitValues} icon="☠" tone="negative" />
    </div>

    {draft ? <form className="general-frame general-edit-form" ref={editor} onSubmit={save}
      data-unsaved={Object.keys(draft).some((key) => draft[key] !== formValues[key])}>
      <h2>Karakteradatok szerkesztése</h2>
      <div className="general-inputs">
        {[["name", "Név"], ...profileFields].map(([key, label, , unit]) =>
          <label key={key}>{label}{unit && ` (${unit})`}
            <input required={key === "name"} value={draft[key] ?? ""}
              onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
          </label>)}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="general-edit-actions">
        <button className="general-frame" type="submit">Mentés</button>
        <button className="general-frame" type="button" onClick={closeEdit}>Mégse</button>
      </div>
    </form> : <button ref={editButton} className="general-frame general-edit" type="button" onClick={startEdit}><Icon>✎</Icon>Szerkesztés</button>}

    <nav className="general-nav" aria-label="Karakterlap oldalai">
      {tabs.map(([page, icon, label]) => <button className="general-frame" type="button" key={page}
        aria-current={page === 1 ? "page" : undefined} disabled={page === 5}
        onClick={() => onOpenPage(page)}><Icon>{icon}</Icon>{label}</button>)}
    </nav>

    <dialog ref={dialog} className="general-frame general-menu" aria-labelledby="general-menu-title">
      <h2 id="general-menu-title">Karakterlap menü</h2>
      <button className="general-frame" type="button" onClick={onHome}>Vissza a főmenübe</button>
      <button className="general-frame" type="button" onClick={onLibrary}>Mentett karakterek</button>
      <form method="dialog"><button className="general-frame">Bezárás</button></form>
    </dialog>
    <dialog ref={notifications} className="general-frame general-menu" aria-labelledby="general-notices-title">
      <h2 id="general-notices-title">Értesítések</h2>
      <p>{saveBlocked ? "A helyi karaktermentés nem írható felül. A változtatások csak ebben a munkamenetben érhetők el." : "Nincs új értesítés."}</p>
      <form method="dialog"><button className="general-frame">Bezárás</button></form>
    </dialog>
  </article>;
}
