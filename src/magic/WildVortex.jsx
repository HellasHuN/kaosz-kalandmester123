import { useState } from "react";
import { Orbit, Zap, Dices, Wind } from "lucide-react";
import { wildControlTarget, wildEnergyStatus } from "../magiaSzabalyok.js";
import { readPercentileRoll, rollDie } from "../teszt/dice.js";
import { approveWild, castWild, recordEruption, resolveBacklash, submitWild, wildTable } from "./wildVortex.js";
import "./WildVortex.css";

const zones = { good: "Jó sors", neutral: "Közömbös sors", bad: "Rossz sors" };

function DiceField({ label, value, change }) {
  return <label>{label}<span className="wild-dice"><input value={value} required inputMode="numeric"
    pattern="(00|0?[1-9]|[1-9][0-9]|100)" onChange={event => change(event.target.value)} />
    <button type="button" aria-label={label + " dobása"} onClick={() => change(String(rollDie(100)))}><Dices size={18} /></button></span></label>;
}

function TableResult({ total }) {
  if (!Number.isFinite(total)) return null;
  return <p>{total} · {wildTable(total)}{total >= 6 && total <= 60 && " · Célszemély: 60% a vadmágus, 40% a zónában lévő többiek között."}</p>;
}

function Backlash({ entry, gm, update }) {
  const [face, setFace] = useState("");
  return <article><strong>{entry.name}</strong><p>A tervezett hatás költsége {entry.ep} Ep. Elszámolva {entry.debit} Ep.</p>
    {entry.decision ? <><TableResult total={entry.tableRoll} /><p>{entry.decision}</p></> :
      gm ? <form onSubmit={event => {
        event.preventDefault();
        const decision = new FormData(event.currentTarget).get("decision");
        update((previous, current) => resolveBacklash(current, previous, entry.id, readPercentileRoll(face), decision, gm));
      }}><DiceField label="Visszahatás k100" value={face} change={setFace} /><TableResult total={readPercentileRoll(face)} />
        <label>KM által meghatározott következmény<textarea name="decision" required /></label><button>Visszahatás rögzítése</button></form> :
        <p>A KM döntése szükséges a visszahatásról.</p>}</article>;
}

function Eruption({ character, gm, update }) {
  const [zone, setZone] = useState("");
  const [attempt, setAttempt] = useState(false);
  const [control, setControl] = useState("");
  const [face, setFace] = useState("");
  const [notice, setNotice] = useState("");
  const tryControl = zone === "good" && attempt;
  const controlRoll = tryControl ? readPercentileRoll(control) : null;
  const target = wildControlTarget(character, 10);
  const controlled = tryControl && target != null && controlRoll != null && controlRoll <= target;
  const tableRoll = readPercentileRoll(face);
  return <details className="wild-rite"><summary><Wind />Spontán kitörés</summary>
    <p>A KM rendeli el a sorspróbát. Jó sorsnál megkísérelhető a kontroll 10-es nehézséggel. Rossz sorsnál a táblázati dobáshoz 25 jár.</p>
    {gm && <form onSubmit={event => {
      event.preventDefault();
      const action = { id: crypto.randomUUID(), zone, controlRoll, tableRoll, decision: new FormData(event.currentTarget).get("decision") };
      if (update((previous, current) => recordEruption(current, previous, action, gm))) {
        event.currentTarget.reset(); setZone(""); setAttempt(false); setControl(""); setFace(""); setNotice("A kitörést rögzítetted.");
      }
    }}><label>Sorspróba eredménye<select value={zone} required onChange={event => setZone(event.target.value)}>
      <option value="">Válassz sorszónát</option>{Object.entries(zones).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      {zone === "good" && <label><span><input type="checkbox" checked={attempt} onChange={event => setAttempt(event.target.checked)} /> Kontroll megkísérlése</span></label>}
      {tryControl && <><DiceField label="Kitörés kontrollpróbája" value={control} change={setControl} /><p>Célszám {target ?? "KM"} · nehézség 10</p></>}
      {zone && !controlled && <><DiceField label="Kitörés k100" value={face} change={setFace} /><TableResult total={tableRoll == null ? null : tableRoll + (zone === "bad" ? 25 : 0)} /></>}
      <label>{controlled ? "A választott hatás" : "KM által meghatározott kitörés"}<textarea name="decision" required /></label>
      <button>Kitörés rögzítése</button></form>}{notice && <p role="status">{notice}</p>}
  </details>;
}

export default function WildVortex({ character, magic, limits, selector, update, km, editing, creation }) {
  const gm = Boolean(km && editing);
  const effects = magic.wildEffects ?? [];
  const events = magic.wildEvents ?? [];
  const [selected, setSelected] = useState("");
  const [face, setFace] = useState("");
  const [notice, setNotice] = useState("");
  const effect = effects.find(e => String(e.id) === selected) ?? effects[0];
  const target = effect && wildControlTarget(character, effect.difficulty);
  const risk = effect && wildEnergyStatus(character, magic, effect.ep);
  const overflow = risk?.state === "overflow";
  return <section className="path-vortex wild-sanctum">
    <header className="path-storm"><Orbit aria-hidden="true" size={38} /><div><h2>Vadmágikus örvény</h2><p>Irányított vadmágia</p></div>{selector}</header>
    <dl className="wild-gauges"><div><dt>Esszenciakontroll</dt><dd>{character.skills.Esszenciakontroll}. szint</dd></div>
      <div><dt>Aktív Ep</dt><dd>{magic.activeEp ?? "—"} / {limits.activeEp}</dd></div></dl>
    <div className="wild-core">
      <section className="wild-directed mw-effects">
        <h3><Zap />Irányított hatás</h3>
        {effects.map(e => <article key={e.id}><strong>{e.name}</strong><p>{e.description} · {e.ep} Ep · Nehézség {e.difficulty}</p>
          <small>{wildEnergyStatus(character, magic, e.ep)?.reasons.join(" ")}</small>
          {gm && <button type="button" onClick={() => update(previous => ({ ...previous, wildEffects: previous.wildEffects.filter(item => item.id !== e.id) }))}>Hatás törlése</button>}</article>)}
        <details><summary>Saját hatás tervezése</summary><form onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const request = { id: crypto.randomUUID(), name: fields.get("name").trim(), description: fields.get("description").trim() };
          if (update((previous, current) => submitWild(current, previous, request))) event.currentTarget.reset();
        }}><label>Hatás neve<input name="name" required /></label><label>Hatás leírása<textarea name="description" required /></label>
          <button>KM-bírálat kérése</button></form></details>
        {(magic.wildRequests ?? []).map(req => <article key={req.id}><strong>{req.name}</strong><p>{req.description} · KM-bírálatra vár</p>
          {gm && <form onSubmit={event => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            const ep = Number(fields.get("ep")), difficulty = Number(fields.get("difficulty"));
            update((previous, current) => approveWild(current, previous, req.id, ep, difficulty, gm));
          }}><label>Végleges nehézség<input name="difficulty" type="number" min="1" required /></label>
            <label>Végleges Ep-igény<input name="ep" type="number" min="0" step="any" required /></label><button>Hatás jóváhagyása</button></form>}</article>)}
      </section>
      <section className="wild-trial"><h3><Dices />Esszenciakontroll-próba</h3>
        {effect ? <form onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const action = { id: crypto.randomUUID(), effectId: effect.id, roll: readPercentileRoll(face),
            debit: Number(fields.get("debit")), kmSuccess: fields.get("outcome") === "success" };
          if (update((previous, current) => castWild(current, previous, action, gm))) {
            setFace(""); setNotice("A próbát és az Ep-változást rögzítetted.");
          } else setNotice("A próbához ellenőrizni kell a jogosultságot és az Ep-keretet.");
        }}><label>Elbírált hatás<select aria-label="Elbírált hatás" value={String(effect.id)} onChange={e => { setSelected(e.target.value); setFace(""); }}>
          {effects.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
          <p>Célszám {target ?? "KM"} · {effect.ep} Ep · Nehézség {effect.difficulty}</p>
          {!creation && <><DiceField label="Irányított próba k100" value={face} change={setFace} />
            {gm && target == null && <label>KM által megítélt próba<select name="outcome" defaultValue="" required>
              <option value="">Válassz</option><option value="success">Sikeres</option><option value="failure">Sikertelen</option></select></label>}
            {gm && overflow && <label>Túlcsorduláskor elszámolt aktív Ep<input name="debit" type="number" min="0" max={Math.min(magic.activeEp ?? 0, effect.ep)} step="any" required /></label>}
            <button disabled={(target == null && !gm) || (risk && !(gm && overflow))}>Irányított próba rögzítése</button></>}
          {notice && <p role="status">{notice}</p>}</form> : <p>A próbához előbb bíráltass el egy saját hatást a KM-mel.</p>}
      </section>
    </div>
    <details className="wild-rite" open={events.some(e => e.kind === "cast" && !e.success && !e.decision) || undefined}>
      <summary><Zap />Visszahatás</summary><p>Sikertelenségnél a tervezett Ep elvész. A visszahatást külön k100 határozza meg.</p>
      {events.filter(e => e.kind === "cast" && !e.success).map(e => <Backlash key={e.id} entry={e} gm={gm} update={update} />)}
    </details>
    <Eruption character={character} gm={gm && !creation} update={update} />
    {events.length > 0 && <details className="wild-rite"><summary>Örvénynapló</summary>
      {[...events].reverse().map(e => <article key={e.id}><strong>{e.name}</strong>{e.kind === "cast"
        ? <p>k100 {e.roll} · Célszám {e.target ?? "KM"} · {e.success ? "Siker" : "Rontás"} · {e.previousEp} → {e.remainingEp} Ep{e.overflow && " · Túlcsordulás: az esszenciaszörnyek támadnak."}</p>
        : <><p>{zones[e.zone]}{e.controlRoll != null && " · Kontroll " + e.controlRoll + " / " + e.target}{e.controlled && " · Irányított kitörés"}</p>
          {e.total != null && <><p>k100 {e.tableRoll}{e.zone === "bad" && " + 25"}</p><TableResult total={e.total} /></>}<p>{e.decision}</p></>}</article>)}
    </details>}
  </section>;
}
