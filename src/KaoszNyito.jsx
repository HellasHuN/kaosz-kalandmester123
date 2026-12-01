import { ClipboardList, Dices, Scale, Settings, Swords, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { maxHealth } from "./eletero.js";
import { readMagic, magicLimits } from "./magiaSzabalyok.js";
import { characterProfession, matchesCharacter } from "./karakterNyitas.js";
import "./KaoszNyito.css";

import { pageAncestryTheme, portraitUrl } from "./teszt/ancestryTheme.js";

export function Portrait({ character, className = "" }) {
  const src = character.race ? portraitUrl(character.race, character.subrace, character.gender)
    : `${import.meta.env.BASE_URL}kaosz-nyito/jelveny.webp`;
  return <img className={className} src={src} alt="" />;
}

function Crest({ children }) {
  return <span className="kn-crest" aria-hidden="true">{children}</span>;
}

function Button({ children, onClick, tone, icon, type = "button" }) {
  return <button type={type} className="kn-button kn-frame" data-tone={tone} onClick={onClick}>
    {icon && <span className="kn-icon" aria-hidden="true">{icon}</span>}{children}
  </button>;
}

function Header({ title, creation, children }) {
  return <header className={`kn-hero${creation ? " kn-hero-creation" : ""}`}>
    <div className="kn-brand">
      <span className="kn-brand-emblem" aria-hidden="true">{creation ? "✧" : <Scale />}</span>
      <strong>KÁOSZ</strong>
      <span className="kn-brand-series">SZEREPJÁTÉK</span>
      <small>{creation ? "KÁOSZ TESZT 1.3" : "KÁOSZ TESZT 1.4"}</small>
      <span className="kn-brand-tag kn-frame">Kalandmester Segítő Program</span>
    </div>
    <div className="kn-title kn-frame"><span aria-hidden="true">✦</span><h1>{title}</h1><span aria-hidden="true">✦</span></div>
    {children}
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
    ["Származási hely", character.profile?.birthplace || character.birthplace || character.szarmazasiHely],
    ["Származás", character.profile?.origin || character.origin],
    ["Jártasságpont", character.jp],
  ].filter(([, value]) => value != null && value !== "");
  return <section id="kn-preview" className="kn-preview kn-frame" aria-label="Karakter előnézete">
    <div className="kn-preview-art" style={pageAncestryTheme(character.race, character.subrace, character.gender)}>
      <Portrait character={character} />
      <Crest>✦</Crest>
    </div>
    <div className="kn-preview-content">
      <h2>{character.name}</h2>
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

export function MainMenu({ characters, viewMemory, saveView, onNew, onLoad, onEdit, onDelete, onGM, onSettings }) {
  const [query, setQuery] = useState(viewMemory?.query ?? "");
  const [selection, setSelection] = useState(viewMemory?.selection ?? null);
  function updatePreview(key, value, setter) {
    if (viewMemory) {
      viewMemory[key] = value;
      saveView?.();
    }
    setter(value);
  }
  const filtered = characters.filter((character) => matchesCharacter(character, query));
  const current = filtered.find(({ id }) => id === selection) ?? filtered[0];

  return <div className="kn-screen kn-home">
    <Header title="Főmenü">
      <nav className="kn-home-nav kn-frame" aria-label="Fő navigáció">
        <Button icon={<Swords />} onClick={onNew}>Karakteralkotás</Button>
        <Button icon={<Users />} onClick={() => document.getElementById("kn-saved").scrollIntoView()}>Mentett karakterek</Button>
        {current && <Button icon={<ClipboardList />} onClick={() => document.getElementById("kn-preview").scrollIntoView()}>Karakterlap</Button>}
        {onGM && <Button icon={<Dices />} onClick={onGM}>Kalandmester</Button>}
        {onSettings && <Button icon={<Settings />} onClick={onSettings}>Beállítások</Button>}
      </nav>
    </Header>
    <div className="kn-menu">
      <section className="kn-list kn-frame" aria-labelledby="kn-saved">
        <div className="kn-list-heading"><h2 id="kn-saved">Mentett karakterek</h2><span>{characters.length}</span></div>
        <div className="kn-search kn-frame">
          <span aria-hidden="true">⌕</span>
          <input type="search" aria-label="Karakter keresése" placeholder="Karakter keresése…" value={query} onChange={(event) => updatePreview("query", event.target.value, setQuery)} />
          {query && <button type="button" aria-label="Keresés törlése" onClick={() => updatePreview("query", "", setQuery)}>×</button>}
        </div>
        <ul>
          {filtered.map((character) => <li key={character.id}>
            <button type="button" className="kn-row kn-frame" aria-pressed={character === current} onClick={() => updatePreview("selection", character.id, setSelection)}>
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
    <div className="kn-home-return">
      <Button icon="⌂" onClick={() => window.scrollTo(0, 0)}>Főmenü</Button>
    </div>
  </div>;
}

export function CharacterOpening({ identity, fields, error, onApprove, onBack }) {
  const [submitted, setSubmitted] = useState(false);
  return <div className="kn-screen">
    <Header title="Karakteralkotás" creation />
    <form className="kn-opening kn-frame" noValidate onSubmit={(event) => {
      event.preventDefault();
      setSubmitted(true);
      if (!error) onApprove();
    }}>
      <h2>Alapadatok</h2>
      {identity.race && <div className="kn-opening-ancestry" style={pageAncestryTheme(identity.race, identity.subrace, identity.gender)}>
        <Portrait character={identity} />
      </div>}
      {fields}
      {submitted && error && <p className="kn-error" role="alert">{error}</p>}
      <div className="kn-opening-actions">
        <Button onClick={onBack}>Vissza</Button>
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
