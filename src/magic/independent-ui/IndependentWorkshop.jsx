import { useState } from "react";
import { availableMagicEp, magicLimits } from "../../magiaSzabalyok.js";
import { getRows } from "../workshop.js";
import { spellArt, spellText } from "../standaloneArtwork.js";
import "./style.css";

export default function IndependentWorkshop({ character, magic, form, setForm, km, testAccess, renderCasting, costLabel }) {
  const [book, setBook] = useState(false);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [known, setKnown] = useState(false);
  const [selected, setSelected] = useState("official:esszencia-erzekelese");
  const [casting, setCasting] = useState(false);
  const options = { form, codex: "Kódexfüggetlen", km, testAccess };
  const all = getRows(character, magic, options);
  const types = [...new Set(all.map(({ spell }) => spell.type))].sort((a, b) => a.localeCompare(b, "hu"));
  const rows = getRows(character, magic, { ...options, query, type, known: known || book });
  const active = rows.find(({ spell }) => spell.id === selected) ?? rows[0];
  const spell = active?.spell;
  const illustration = item => {
    const url = spellArt(item);
    return url && <img className="illustration" src={url} alt="" />;
  };

  function selectFormula(id) {
    setSelected(id);
    setCasting(false);
  }

  return <section className="independent-vault" aria-label="Kódexfüggetlen mágia">
    <header className="masthead frame">
      <div className="brand"><span className="crest" aria-hidden="true">✦</span>
        <div><h2>Kódexfüggetlen mágia</h2><p>{character.name}</p></div>
      </div>
      <dl className="reserves">
        {[
          ["Aktív Ep", magic.activeEp], ["Felszabadítható Ep", magicLimits(character).release],
          ["Szabad Ep", availableMagicEp(character, magic)], ["Esszenciapajzs", magic.shield],
        ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}
      </dl>
      <nav aria-label="Kódex navigáció">
        <button type="button" aria-pressed={!book} onClick={() => { setBook(false); setCasting(false); }}>Kódex</button>
        <button type="button" aria-pressed={book} onClick={() => { setBook(true); setCasting(false); }}>Varázskönyv</button>
        <label>Mágiaút <select aria-label="Mágiaút" value={form} onChange={event => {
          setForm(event.target.value);
          setCasting(false);
        }}><option value="academic">Akadémikus</option><option value="sacred">Szakrális</option></select></label>
      </nav>
    </header>
    <div className="layout">
      <aside className="catalog frame" aria-label={book ? "Varázskönyv" : "Varázslatlista"}>
        <div className="filters">
          <input type="search" aria-label="Varázslat keresése" placeholder="Keresés a varázslatok között…" value={query}
            onChange={event => { setQuery(event.target.value); setCasting(false); }} />
          <select aria-label="Varázslattípus" value={type} onChange={event => { setType(event.target.value); setCasting(false); }}>
            <option value="">Összes típus</option>{types.map(value => <option key={value}>{value}</option>)}
          </select>
          {!book && <label><input type="checkbox" checked={known} onChange={event => {
            setKnown(event.target.checked);
            setCasting(false);
          }} /> Ismert formulák</label>}
        </div>
        <div className="spellList">
          {rows.map(row => <button key={row.spell.id} type="button" className="spell" aria-pressed={row === active}
            onClick={() => selectFormula(row.spell.id)}>
            {illustration(row.spell)}<span><strong>{row.spell.name}</strong>
              <small>{row.access.temporary ? "Ismert (TESZT)" : row.access.recorded ? "Rögzített" : "Elsajátításra vár"}</small>
            </span>
          </button>)}
          {rows.length === 0 && <p>Nincs találat.</p>}
        </div>
      </aside>
      <div className="detailColumn">
        {spell && <article className="parchment frame detail">
          <div className="folio"><span>{spell.type}</span><span>Alapkönyv · {spell.page}. oldal</span></div>
          <div className="spellHero">{illustration(spell)}<div><h3>{spell.name}</h3><p>{spellText(spell) ?? spell.note}</p></div></div>
          <dl>{[
            ["Nehézség", spell.difficulty], ["Esszenciaigény", costLabel(spell.ep)],
            ["Erő", spell.power], ["Hatótávolság", spell.range], ["Komponensek", spell.components],
            ["Elmondási idő", spell.castTime], ["Hatóidő", spell.duration],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl>
          <footer className="actions"><button type="button" className="glow" aria-expanded={casting}
            onClick={() => setCasting(!casting)}>{casting ? "Panel bezárása" : "Elvarázsol"}</button></footer>
        </article>}
        {casting && active && renderCasting(active)}
      </div>
    </div>
  </section>;
}
