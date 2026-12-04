import { useState } from "react";
import { Compass, Feather } from "lucide-react";
import { freeEnergyStatus, freeMagicTrial } from "../magiaSzabalyok.js";
import { approveFreeEffect, freeQuote, patternName, submitFreeRequest } from "./freeWorkshop.js";
import "./FreeWorkshop.css";

const emptyDraft = { name: "", description: "", patternIds: [], equivalent: false };

function Pricing({ quote, editing }) {
  return <div className="free-pricing">{[["difficulty", "Végleges nehézség"], ["ep", "Végleges Ep-igény"]].map(([key, label]) =>
    <label key={key}>{label}{editing
      ? <input name={key} type="number" min={key === "ep" ? 0 : 1} step={key === "ep" ? "any" : 1}
          key={quote[key] ?? "manual"} defaultValue={quote[key] ?? ""} readOnly={quote[key] != null} required />
      : <strong>{quote[key] ?? "KM-bírálat"}</strong>}</label>)}</div>;
}

function readPricing(form) {
  const data = new FormData(form);
  return { difficulty: Number(data.get("difficulty")), ep: Number(data.get("ep")) };
}

export default function FreeWorkshop({ character, magic, selector, update, km, editing, patterns }) {
  const [draft, setDraft] = useState(emptyDraft);
  const [notice, setNotice] = useState("");
  const gm = km && editing;
  const pending = magic.freeEffectRequests ?? [];
  const approved = magic.freeEffects ?? [];
  const patch = changes => setDraft(previous => ({ ...previous, ...changes }));
  const options = patterns.filter(spell => !draft.patternIds.includes(spell.id));

  function submit(event) {
    event.preventDefault();
    const request = { ...draft, id: crypto.randomUUID(), name: draft.name.trim(), description: draft.description.trim() };
    const values = readPricing(event.currentTarget);
    const ok = update((previous, current) => gm
      ? approveFreeEffect(current, previous, request, values, true, true)
      : submitFreeRequest(current, previous, request));
    if (ok) {
      setDraft(emptyDraft);
      event.currentTarget.reset();
    }
    setNotice(ok ? (gm ? "A hatást jóváhagytad." : "A hatás KM-bírálatra vár.") : "Ellenőrizd a hatás adatait és a minták jogosultságát.");
  }

  return <section className="path-workbench free-studio">
    <header className="path-desk"><Compass size={38} aria-hidden="true" /><div><h2>Szabadmágikus műhely</h2>
      <p>Mágiahasználat (szabad) · {character.skills["Mágiahasználat (szabad)"]}. szint</p></div>{selector}</header>
    <div className="free-folio">
      <form className="free-draft" onSubmit={submit}>
        <h3><Feather aria-hidden="true" /> Saját hatás tervezése</h3>
        <label>Hatás neve<input value={draft.name} required onChange={event => patch({ name: event.target.value })} /></label>
        <label>Hatás leírása<textarea value={draft.description} required rows="3" onChange={event => patch({ description: event.target.value })} /></label>
        <label>Minta hozzáadása<select value="" onChange={event => {
          if (event.target.value) patch({ patternIds: [...draft.patternIds, event.target.value], equivalent: false });
        }}><option value="">Válassz mintát, vagy tervezz saját hatást</option>{options.map(spell =>
          <option key={spell.id} value={spell.id}>{spell.name} · {spell.codex}</option>)}</select></label>
        {draft.patternIds.length > 0 && <ul className="free-chips">{draft.patternIds.map(id => <li key={id}>
          <button type="button" aria-label={patternName(id) + " eltávolítása"}
            onClick={() => patch({ patternIds: draft.patternIds.filter(value => value !== id), equivalent: false })}>{patternName(id)} ×</button></li>)}</ul>}
        {draft.patternIds.length === 1 && <label className="free-equivalent"><input type="checkbox" checked={draft.equivalent}
          onChange={event => patch({ equivalent: event.target.checked })} />A hatás megegyezik a hivatalos mintával</label>}
        <p>{draft.equivalent ? "A hivatalos mintához képest +2 nehézség és +20% Ep." : "Az egyedi hatás végleges nehézségét és Ep-igényét a KM határozza meg."}</p>
        <Pricing quote={freeQuote(draft)} editing={gm} />
        <button className="free-send" type="submit">{gm ? "Szabadmágikus hatás hozzáadása" : "KM elé küldés"}</button>
        {notice && <p role="status">{notice}</p>}
      </form>
      <section className="mw-effects mw-settings free-journal">
        <h3>Bírálatra váró hatások</h3>
        {!pending.length && <p>Nincs függő kérés.</p>}
        {pending.map(request => <article key={request.id}><strong>{request.name}</strong><p>{request.description}</p>
          {request.patternIds.length > 0 && <small>{request.patternIds.map(patternName).join(" · ")}</small>}
          <form onSubmit={event => {
            event.preventDefault();
            const values = readPricing(event.currentTarget);
            setNotice(update((previous, current) => approveFreeEffect(current, previous, request, values, gm))
              ? "A hatást jóváhagytad." : "A hatás jelenleg nem hagyható jóvá.");
          }}><Pricing quote={freeQuote(request)} editing={gm} />{gm && <button type="submit">Hatás jóváhagyása</button>}</form>
        </article>)}
        <h3>KM által elbírált hatások</h3>
        {!approved.length && <p>Még nincs jóváhagyott saját hatás.</p>}
        {approved.map(effect => <article key={effect.id}><strong>{effect.name}</strong><p>{effect.description}</p>
          <small>{effect.ep} Ep · Nehézség: {effect.difficulty} · Célszám: {freeMagicTrial(character, effect.difficulty).target ?? "KM"}</small>
          <p>{freeEnergyStatus(character, magic, effect.ep)?.reasons.join(" ")}</p>
          <button type="button" onClick={() => {
            patch({ name: effect.name, description: effect.description, equivalent: Boolean(effect.equivalent),
              patternIds: (effect.patternIds ?? []).filter(id => patterns.some(spell => spell.id === id)) });
            setNotice("A jóváhagyott hatás adatai a tervezőbe kerültek.");
          }}>Új terv ebből</button></article>)}
      </section>
    </div>
  </section>;
}
