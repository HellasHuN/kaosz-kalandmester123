import { Compass, Flame, Sun, Waves } from "lucide-react";
import { reservedEp } from "../magiaSzabalyok.js";
import { catalog } from "./workshop.js";

const spellsById = new Map(catalog.map(spell => [spell.id, spell]));

export default function PathWorkspace({ form, character, magic, limits, selector, resources, effects, onReservation }) {
  if (form === "sacred") {
    const requests = magic.acquisitions.filter(entry => entry.form === "sacred");
    return <section className="path-sanctuary">
      <header className="path-altar">
        <Sun size={36} aria-hidden="true" />
        <div><h2>Papi szentély</h2><p>{magic.patron} · Elhivatottság {character.skills["Elhivatottság*"]}. szint</p></div>
        {selector}
      </header>
      <section className="path-reservations"><h3>Kikért varázslatok</h3>
        {requests.length ? <ul>{requests.map(entry => {
          const spell = spellsById.get(entry.spellId);
          const ep = reservedEp(entry);
          return <li key={entry.spellId}>
            {spell && onReservation.allowed.has(spell.id)
              ? <button type="button" onClick={() => onReservation.open(spell.id)}>{spell.name}</button>
              : <span>{spell?.name ?? "Korábbi kikérés"}</span>}
            <small>{ep == null ? "A foglalás ellenőrzésre vár" : `${ep} Ep foglalás`}</small>
          </li>;
        })}</ul> : <p>Még nincs kikért varázslat.</p>}
      </section>
      {resources}
    </section>;
  }
  if (form === "wild") {
    return <section className="path-vortex">
      <header className="path-storm"><Waves aria-hidden="true" size={38} /><div><h2>Vadmágikus örvény</h2>
        <p>Spontán mágia · Esszenciakontroll {character.skills.Esszenciakontroll}. szint</p></div>{selector}</header>
      <div className="path-risk"><Flame aria-hidden="true" /><div><h3>Varázserő és túlcsordulás</h3>
        <p>A Varázserő maximuma <strong>{limits.activeEp} Ep</strong>. E fölött a hatás túlcsordulást igényel.</p></div></div>
      {resources}
      {effects}
    </section>;
  }
  return <section className="path-workbench">
    <header className="path-desk"><Compass aria-hidden="true" size={36} /><div><h2>Szabadmágikus műhely</h2>
      <p>Mágiahasználat (szabad) · {character.skills["Mágiahasználat (szabad)"]}. szint</p></div>{selector}</header>
    <div className="path-notebook"><div><h3>Ep-keret</h3>{resources}</div>{effects}</div>
  </section>;
}
