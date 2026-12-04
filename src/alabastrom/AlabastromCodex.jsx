import { useState } from "react";
import { BookOpen, Cloud, Search, Wind } from "lucide-react";
import { availableMagicEp, magicLimits, readMagic, spellAccess } from "../magiaSzabalyok.js";
import { airSpells } from "./rules.js";
import "./codex.css";

const fold = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("hu");
const valueText = value => value == null ? "Nincs rögzítve" : value;
function SpellArt({ spell, className, artwork }) {
  return <img alt="" className={`air-art ${className ?? ""}`} src={artwork?.(spell) ?? `${import.meta.env.BASE_URL}magic-alabastrom/${spell.id.slice(9)}.webp`} />;
}

function SpellDetails({ spell, trial, onCast, artwork, labelCost }) {
  const listedCost = labelCost?.(spell.ep) ?? `${spell.ep.label ?? `${spell.ep.amount}${spell.ep.unit ? " / " + spell.ep.unit : ""}`} Ep`;
  return <article className="air-paper air-details">
    <SpellArt spell={spell} className="air-portrait" artwork={artwork} />
    <h2>{spell.name}</h2>
    <p>{spell.effect}</p>
    <dl>
      <dt>Típus</dt><dd>{spell.type}</dd>
      <dt>Nehézség</dt><dd>{spell.difficulty}</dd>
      <dt>Létrehozási esély</dt><dd>{trial == null ? "—" : `${trial}%`}</dd>
      <dt>Esszenciaigény</dt><dd>{listedCost}</dd>
      <dt>Erő</dt><dd>{spell.power}</dd>
      <dt>Hatótávolság</dt><dd>{spell.range}</dd>
      <dt>Komponensek</dt><dd>{spell.components}</dd>
      <dt>Elmondási idő</dt><dd>{spell.castTime}</dd>
      <dt>Hatóidő</dt><dd>{spell.duration}</dd>
    </dl>
    {spell.page != null && <small>KÁOSZ Szerepjáték, {spell.page}. oldal</small>}
    <button className="air-primary" type="button" onClick={onCast}>Elvarázsol</button>
  </article>;
}

export default function AlabastromCodex({ character, form, paths, labels, setForm, renderCasting, preview, testAccess,
  entries = airSpells, title = "Alabástrom kódex", school = "Légmágia", icon: Icon = Wind, theme, artwork, labelCost }) {
  const [selected, select] = useState(entries[0]?.id);
  const [query, search] = useState("");
  const [type, filter] = useState("");
  const [known, filterKnown] = useState("");
  const [book, setBook] = useState(false);
  const [casting, setCasting] = useState(false);
  const magic = readMagic(character);
  const limits = magicLimits(character);
  const access = spell => spellAccess(character, magic, spell, form, { testAccess });
  if (form === "sacred") entries = entries.filter(spell => access(spell).allowed);
  const knows = spell => {
    const permission = access(spell);
    return permission.allowed && (permission.automatic || permission.recorded || permission.temporary);
  };
  const types = [...new Set(entries.map(spell => spell.type))].sort((a, b) => a.localeCompare(b, "hu"));
  const visible = entries.filter(spell => fold(spell.name).includes(fold(query.trim())) &&
    (!type || type === spell.type) && (!known || (known === "available" ? access(spell).allowed : knows(spell) === (known === "known"))));
  const spell = visible.find(entry => entry.id === selected) ?? visible[0];
  const trial = spell && preview(spell).target;

  return <section className="air-codex" aria-label={title} data-themed={Boolean(theme)} style={theme}>
    <header className="air-mast"><Icon aria-hidden="true" /><div><h1>{title}</h1><span>{school}</span></div></header>
    <dl className="air-stats">
      <div><dt>Aktív Ep</dt><dd>{valueText(magic.activeEp)}</dd></div>
      <div><dt>Felszabadítható Ep</dt><dd>{limits.release}</dd></div>
      <div><dt>Szabad Ep</dt><dd>{valueText(availableMagicEp(character, magic))}</dd></div>
      <div><dt>Esszenciapajzs</dt><dd>{valueText(magic.shield)}</dd></div>
    </dl>
    <nav className="air-tabs" aria-label="A kódex nézetei">
      <button type="button" aria-pressed={!book} onClick={() => setBook(false)}><Cloud /> Varázslatok</button>
      <button type="button" aria-pressed={book} onClick={() => setBook(true)}><BookOpen /> Varázskönyv</button>
      <label>Mágiaforma <select value={form} onChange={event => { setForm(event.target.value); setCasting(false); }}>
        {paths.map(path => <option key={path} value={path}>{labels[path]}</option>)}
      </select></label>
    </nav>
    {book ? <section className="air-paper air-book">
      <h2>{form === "sacred" ? "Kikért varázslatok" : "Elsajátított varázslatok"}</h2>
      <ul>{entries.filter(knows).map(item => <li key={item.id}><button type="button" onClick={() => {
        search(""); filter(""); filterKnown(""); select(item.id); setBook(false);
      }}>{item.name}</button></li>)}</ul>
    </section> : <>
      <div className="air-filters">
        <label><Search /><input aria-label="Név szerinti keresés" placeholder="Keresés a varázslatok között…" value={query} onChange={event => { search(event.target.value); setCasting(false); }} /></label>
        <select aria-label="Típus" value={type} onChange={event => { filter(event.target.value); setCasting(false); }}><option value="">Összes típus</option>{types.map(item => <option key={item}>{item}</option>)}</select>
        <select aria-label="Ismeret állapota" value={known} onChange={event => { filterKnown(event.target.value); setCasting(false); }}><option value="">Összes varázslat</option><option value="known">Rögzített</option><option value="unknown">Nincs rögzítve</option><option value="available">Elérhető</option></select>
      </div>
      <div className="air-layout">
        <ul className="air-spells" aria-label="Varázslatok" tabIndex={0}>{visible.map(item => <li key={item.id}><button className="air-paper" type="button" aria-pressed={spell?.id === item.id} onClick={() => { select(item.id); setCasting(false); }}>
          <SpellArt spell={item} artwork={artwork} /><span>{item.name}<small>{knows(item) ? "Rögzített" : "Nincs rögzítve"}</small></span>
        </button></li>)}</ul>
        {spell ? <div>
          <SpellDetails spell={spell} trial={trial} artwork={artwork} labelCost={labelCost} onCast={() => setCasting(!casting)} />
          {casting && renderCasting(spell, access(spell))}
        </div> : <p className="air-paper air-book" role="status">Nincs a szűrésnek megfelelő varázslat.</p>}
      </div>
    </>}
  </section>;
}
