import { useState } from "react";
import { setAcademicRestriction } from "../teszt/academic.js";
import { catalog, codexOrder } from "./workshop.js";

export default function AcademicRestrictions({ magic, update, km, editing }) {
  const [kind, setKind] = useState("spell");
  const [value, setValue] = useState("");
  if (!km || !editing) return null;
  const entries = (magic.restrictedSpells ?? []).filter(entry => entry.form === "academic");
  const books = magic.academicDeniedCodices ?? [];
  const choices = kind === "codex"
    ? codexOrder.slice(1).filter(name => !books.includes(name)).map(name => [name, name])
    : catalog.filter(spell => !entries.some(entry => entry.spellId === spell.id)).map(spell => [spell.id, spell.name + " · " + spell.codex]);
  const change = (type, target, denied) => update(previous => setAcademicRestriction(previous, type, target, denied, km && editing));
  return <section aria-label="Akadémikus kizárások">
    <h3>Akadémikus kizárások</h3>
    <label className="mw-type">Kizárás típusa<select value={kind} onChange={event => { setKind(event.target.value); setValue(""); }}>
      <option value="spell">Egy varázslat</option><option value="codex">Teljes kódex</option></select></label>
    <label className="mw-type">Kizárandó tétel<select value={value} onChange={event => setValue(event.target.value)}>
      <option value="">Válassz tételt</option>{choices.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
    <button type="button" disabled={!value} onClick={() => { change(kind, value, true); setValue(""); }}>Kizárás</button>
    {[...books.map(name => ["codex", name, name]), ...entries.map(entry => ["spell", entry.spellId,
      catalog.find(spell => spell.id === entry.spellId)?.name ?? entry.spellId])].map(([type, id, name]) =>
      <p key={type + id}>{name} <button type="button" aria-label={name + " kizárásának feloldása"} onClick={() => change(type, id, false)}>Feloldás</button></p>)}
  </section>;
}
