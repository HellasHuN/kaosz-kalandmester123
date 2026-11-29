import { useEffect, useRef, useState } from "react";
import { maxHealth } from "./eletero.js";
import { readMagic, magicLimits } from "./magiaSzabalyok.js";
import { characterProfession, matchesCharacter } from "./karakterNyitas.js";
import "./KaoszNyito.css";

const illustrations = {
  Ember: "ember", Elf: "elf", Ork: "ork", Gilf: "gilf", Ogár: "ogar", Gnóm: "gnom", Gyíklény: "gyikleny",
  Manó: "mano", Szürkemanó: "szurkemano", Gennymanó: "gennymano", Törpe: "torpe", Tündérke: "tunderke",
};

export function Portrait({ character, className = "" }) {
  const race = character.race?.replace(/^Félvér (.)/u, (_, initial) => initial.toUpperCase());
  const portrait = illustrations[race] ?? "jelveny";
  return <img className={className} src={`${import.meta.env.BASE_URL}kaosz-nyito/${portrait}.webp`} alt="" />;
}

function Crest({ children }) {
  return <span className="kn-crest" aria-hidden="true">{children}</span>;
}

function Button({ children, onClick, tone, icon, type = "button" }) {
  return <button type={type} className="kn-button kn-frame" data-tone={tone} onClick={onClick}>
    {icon && <span className="kn-icon" aria-hidden="true">{icon}</span>}{children}
  </button>;
}

function Header({ title, creation }) {
  return <header className={`kn-hero${creation ? " kn-hero-creation" : ""}`}>
    <div className="kn-brand">
      <span className="kn-brand-emblem" aria-hidden="true">✧</span>
      <strong>KÁOSZ</strong>
      <span className="kn-brand-series">SZEREPJÁTÉK</span>
      <span className="kn-brand-tag kn-frame">Kalandmester Segítő Program</span>
    </div>
    <div className="kn-title kn-frame"><span aria-hidden="true">✦</span><h1>{title}</h1><span aria-hidden="true">✦</span></div>
  </header>;
}

function CharacterPreview({ character, onLoad, onEdit, onDelete }) {
  if (!character) return <section className="kn-empty kn-frame"><Crest>✦</Crest><p>Válassz egy mentett karaktert az előnézethez.</p></section>;
  const magic = readMagic(character);
  const caps = magicLimits(character);
  const health = maxHealth(character);
  const parents = character.ancestry?.parents?.map((parent) => parent?.race).filter(Boolean) ?? [];
  const lineage = parents.length ? parents : [character.parent1, character.parent2].filter(Boolean);
  const details = [
    ["Hivatás", characterProfession(character)],
    ["Alfaj", character.subrace],
    ["Vérvonal", lineage.join(" / ")],
    ["Társadalmi helyzet", character.socialStatus || character.tarsadalmiHelyzet],
    ["Vallás", character.religion || magic.patron],
    ["Származási hely", character.birthplace || character.szarmazasiHely],
    ["Jártasságpont", character.jp],
  ].filter(([, value]) => value != null && value !== "");
  return <section id="kn-preview" className="kn-preview kn-frame" aria-label="Karakter előnézete">
    <div className="kn-preview-art">
      <Portrait character={character} />
      <Crest>✦</Crest>
      <h2>{character.name}</h2>
    </div>
    <div className="kn-preview-content">
      <div className="kn-identity kn-frame">
        <span>♟ {character.race || "—"}</span><span>⚥ {character.gender || (character.race === "Gennymanó" ? "Nincs elkülönült nem" : "—")}</span><span>⌛ {character.age ? `${character.age} év` : "—"}</span>
      </div>
      <div className="kn-resources">
        <div className="kn-frame"><span aria-hidden="true">♥</span><span>Életerő <strong>{character.currentFp ?? (health || "—")} / {health || "—"}</strong></span></div>
        <div className="kn-frame"><span aria-hidden="true">✦</span><span>Aktív Ep <strong>{magic.activeEp ?? "—"} / {caps.activeEp}</strong></span></div>
        <div className="kn-frame"><span aria-hidden="true">⛨</span><span>Esszenciapajzs <strong>{magic.shield ?? "—"} / {caps.shield}</strong></span></div>
      </div>
      <details className="kn-details kn-frame" open>
        <summary>Rövid adatok</summary>
        {details.length ? <dl>{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <p>Nincs további mentett adat.</p>}
      </details>
      <div className="kn-actions">
        <Button tone="green" icon="▶" onClick={() => onLoad(character)}>Betöltés</Button>
        <Button icon="✎" onClick={() => onEdit(character)}>Szerkesztés</Button>
        <Button tone="red" icon="♜" onClick={() => onDelete(character)}>Törlés</Button>
      </div>
    </div>
  </section>;
}

export function MainMenu({ characters, onNew, onLoad, onEdit, onDelete }) {
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState(null);
  const filtered = characters.filter((character) => matchesCharacter(character, query));
  const current = filtered.find(({ id }) => id === selection) ?? filtered[0];

  return <div className="kn-screen">
    <Header title="Főmenü" />
    <div className="kn-menu">
      <section className="kn-list kn-frame" aria-labelledby="kn-saved">
        <div className="kn-list-heading"><h2 id="kn-saved">Mentett karakterek</h2><span>{characters.length}</span></div>
        <div className="kn-search kn-frame">
          <span aria-hidden="true">⌕</span>
          <input type="search" aria-label="Karakter keresése" placeholder="Karakter keresése…" value={query} onChange={(event) => setQuery(event.target.value)} />
          {query && <button type="button" aria-label="Keresés törlése" onClick={() => setQuery("")}>×</button>}
        </div>
        <ul>
          {filtered.map((character) => <li key={character.id}>
            <button type="button" className="kn-row kn-frame" aria-pressed={character === current} onClick={() => setSelection(character.id)}>
              <Portrait character={character} />
              <span><strong>{character.name}</strong><span>{[character.race, character.age && `${character.age} év`].filter(Boolean).join(" · ")}</span>
                {characterProfession(character) && <span>{characterProfession(character)}</span>}</span>
              <span className="kn-row-star" aria-hidden="true">{character === current ? "✦" : "✧"}</span>
            </button>
          </li>)}
        </ul>
        {!filtered.length && <p role="status">{query ? "Nincs találat." : "Még nincs mentett karakter."}</p>}
        <div className="kn-list-art" aria-hidden="true" />
        <Button icon="+" onClick={onNew}>Új karakter létrehozása</Button>
      </section>
      <CharacterPreview character={current} onLoad={onLoad} onEdit={onEdit} onDelete={onDelete} />
    </div>
    <nav className="kn-nav" aria-label="Fő navigáció">
      <a className="kn-frame" href="#kn-start" aria-current="page"><span aria-hidden="true">⌂</span>Főmenü</a>
      <Button icon="✎" onClick={onNew}>Karakteralkotás</Button>
      {current && <a className="kn-frame" href="#kn-preview"><span aria-hidden="true">♟</span>Karakterlap</a>}
    </nav>
  </div>;
}

export function CharacterOpening({ fields, error, onApprove, onBack }) {
  const [submitted, setSubmitted] = useState(false);
  return <div className="kn-screen">
    <Header title="Karakteralkotás" creation />
    <form className="kn-opening kn-frame" noValidate onSubmit={(event) => {
      event.preventDefault();
      setSubmitted(true);
      if (!error) onApprove();
    }}>
      <h2>Alapadatok</h2>
      {fields}
      {submitted && error && <p className="kn-error" role="alert">{error}</p>}
      <div className="kn-opening-actions">
        <Button onClick={onBack}>Vissza a főmenübe</Button>
        <Button tone="red" type="submit">Jóváhagyás és tovább</Button>
      </div>
    </form>
  </div>;
}


export function MenuDialog({ title, onDismiss, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="kn-dialog kn-frame" aria-labelledby="kn-dialog-title"
    onCancel={(event) => { event.preventDefault(); onDismiss(); }}>
    <h2 id="kn-dialog-title">{title}</h2>
    {children}
  </dialog>;
}
