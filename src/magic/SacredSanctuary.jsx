import { useState } from "react";
import { BookOpen, Sun } from "lucide-react";
import { availableMagicEp, reservedEp } from "../magiaSzabalyok.js";
import { catalog } from "./workshop.js";
import { spellArt } from "./standaloneArtwork.js";
import "./SacredSanctuary.css";

const spellsById = new Map(catalog.map(spell => [spell.id, spell]));
const pageSize = 6;

export default function SacredSanctuary({ character, magic, selector, resources, onReservation }) {
  const [page, setPage] = useState(0);
  const reservations = magic.acquisitions.filter(entry => entry.form === "sacred");
  const requested = new Set(reservations.map(entry => entry.spellId));
  const available = catalog.filter(spell => onReservation.allowed.has(spell.id) && !requested.has(spell.id));
  const pages = Math.ceil(available.length / pageSize);
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  const costs = reservations.map(reservedEp);
  const held = costs.includes(null) ? null : costs.reduce((sum, ep) => sum + ep, 0);
  return <section className="path-sanctuary sacred-sanctuary">
    <header className="sanctuary-title"><Sun aria-hidden="true" /><h2>Papi szentély</h2>{selector}</header>
    <div className="sanctuary-chamber">
      <aside className="sanctuary-shrine">
        <span>Választott istenség vagy papság</span>
        <h3>{magic.patron}</h3>
        <p>Elhivatottság · {character.skills["Elhivatottság*"]}. szint</p>
        <section className="sanctuary-essence"><h3>Ep-foglalások</h3><dl>
          <div><dt>Szabad Ep</dt><dd>{availableMagicEp(character, magic) ?? "—"}</dd></div>
          <div><dt>Foglalt Ep</dt><dd>{held ?? "—"}</dd></div>
        </dl></section>
      </aside>
      <div className="sanctuary-prayers">
        <section className="sanctuary-offerings"><h3>Kikérhető varázslatok</h3>
          {available.length ? <><ul>{available.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(spell => {
            const art = spellArt(spell);
            return <li key={spell.id}><button type="button" onClick={() => onReservation.open(spell.id)}>
              {art ? <img alt="" src={art} /> : <BookOpen aria-hidden="true" />}
              <strong>{spell.name}</strong><small>{spell.evilPrayer ? "Kikérés nélkül" : spell.codex}</small>
            </button></li>;
          })}</ul>{pages > 1 && <nav aria-label="Szentély varázslatainak lapozása">
            <button type="button" disabled={!currentPage} onClick={() => setPage(currentPage - 1)}>Előző</button>
            <span>{currentPage + 1} / {pages}</span>
            <button type="button" disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)}>Következő</button>
          </nav>}</> : <p>Ezen a szinten nincs további, igazoltan elérhető varázslat.</p>}
        </section>
        <section className="path-reservations"><h3>Kikért varázslatok</h3>
          {reservations.length ? <ul>{reservations.map(entry => {
            const spell = spellsById.get(entry.spellId);
            const ep = reservedEp(entry);
            return <li key={entry.spellId}>{spell && onReservation.allowed.has(spell.id)
              ? <button type="button" onClick={() => onReservation.open(spell.id)}>{spell.name}</button>
              : <span>{spell?.name ?? "Korábbi kikérés"}</span>}
              <small>{ep == null ? "A foglalás ellenőrzésre vár" : ep + " Ep foglalás"}</small></li>;
          })}</ul> : <p>Még nincs kikért varázslat.</p>}
        </section>
      </div>
    </div>
    {resources}
  </section>;
}
