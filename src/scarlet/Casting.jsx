import { useEffect, useRef, useState } from "react";
import { Dice5, Flame, X } from "lucide-react";
import { parameters, check, componentText, quote } from "./rules.js";
import { rollDie } from "../teszt/dice.js";

export const labels = {
  success: "Sikeres varázslás!", "critical-success": "Abszolút siker!",
  failure: "Sikertelen varázslás!", "critical-failure": "Fatális rontás!",
};

export function Casting({spell, state, form, km, training, close, onCast, onPrayer}) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  const [inputs, setInputs] = useState({});
  const [mode, setMode] = useState("automatic");
  const [roll, setRoll] = useState("");
  const [ruling, setRuling] = useState("success");
  const [modifier, setModifier] = useState(0);
  const [required, setRequired] = useState(3);
  const [confirmed, setConfirmed] = useState(false);
  const [invocation, setInvocation] = useState(1);
  const action = {form, km, training, modifier, required, confirmed, ruling};
  const {price, target, limits, error} = check(state, spell, inputs, action);
  const minimum = quote(spell, {}).ep;
  const prayer = form === "sacred" && error?.includes("ima szükséges");
  const signedRoll = roll === "00" ? 100 : Number(roll);
  const validRoll = /^\d{1,3}$/u.test(roll) && signedRoll >= 1 && signedRoll <= 100;
  const allow = confirmed && (prayer || (!error && (mode !== "physical" || validRoll)));
  return <dialog ref={dialog} className="cast-dialog" onCancel={event => {event.preventDefault(); close();}} aria-labelledby="cast-title">
    <header className="dialog-head"><h2 id="cast-title">{training ? "Tanulás" : prayer ? "Varázslatkérés" : "Varázslás"} – {spell.name}</h2>
      <button type="button" className="icon-button" aria-label="Bezárás" onClick={close}><X /></button></header>
    <form className="paper cast-paper" onSubmit={event => {
      event.preventDefault();
      if (!allow) return;
      if (prayer) onPrayer(inputs, invocation);
      else onCast(inputs, {...action, roll: mode === "automatic" ? rollDie(100) : mode === "physical" ? signedRoll : null});
    }}>
      {!prayer && <>
        <h3><Dice5 size={22}/> Kérsz kockadobást?</h3>
        <div className="roll-options" role="group" aria-label="Dobás módja">
          {[["automatic", "Automatikus"], ["physical", "Kézi"], ...(km ? [["none", "Dobás nélkül"]] : [])].map(([value, label]) =>
            <button type="button" key={value} aria-pressed={mode === value} className={mode === value ? "hot" : ""} onClick={() => setMode(value)}>{label}</button>)}
        </div>
        {mode === "physical" && <label className="field">D100 eredmény <input value={roll} onChange={event => setRoll(event.target.value)} inputMode="numeric" placeholder="01–00" /></label>}
        {mode === "none" && <label className="field">KM-döntés <select value={ruling} onChange={event => setRuling(event.target.value)}>
          <option value="success">Siker</option><option value="failure">Kudarc</option></select></label>}
      </>}
      <h3 className="rule-title">Varázslat beállításai</h3>
      {parameters(spell).map(field => <label className="field" key={field.key}>{field.label}
        {field.options ? <select aria-label={field.label} value={String(inputs[field.key] ?? field.options[0][0])} onChange={event => setInputs({...inputs, [field.key]: field.options.find(([value]) => String(value) === event.target.value)[0]})}>
          {field.options.map(([value, label]) => <option value={String(value)} key={String(value)}>{label}</option>)}
        </select> : <input type="number" min={field.min} max={field.max} step={field.step ?? 1} required
          value={inputs[field.key] ?? field.min} onChange={event => setInputs({...inputs, [field.key]: event.target.value === "" ? "" : Number(event.target.value)})} />}
      </label>)}
      {km && !prayer && <label className="field">{training ? "Tanulási nehézség növelése" : "KM célszám-módosító"}
        <input type="number" value={modifier} min={training ? 0 : -100} max={training ? 11 : 100} onChange={event => setModifier(Number(event.target.value))}/></label>}
      {training && <label className="field">Szükséges egymás utáni sikerek <input type="number" min="2" max="10" value={required} onChange={event => setRequired(Number(event.target.value))}/></label>}
      {prayer && <label className="field">Invokáció (perc) <input type="number" min="1" max="3" value={invocation} onChange={event => setInvocation(Number(event.target.value))}/></label>}
      <div className="cost-frame"><div><Flame size={32}/><strong>{price.ep ?? "—"} Ep</strong></div>
        <dl><div><dt>Alap / eltérés</dt><dd>{minimum} / {price.ep == null ? "—" : `+${price.ep - minimum}`} Ep</dd></div><div><dt>{prayer ? "Könyörgés" : "Célszám"}</dt><dd>{prayer ? `${price.ep * 10} szegmens` : target == null ? "—" : `${target}%`}</dd></div>
        <div><dt>Nehézség / Erő</dt><dd>{price.difficulty} / {price.power}</dd></div>
        <div><dt>Szabad / felszabadítható</dt><dd>{limits.free} / {limits.release} Ep</dd></div></dl>
      </div>
      <p className="cast-components">{prayer ? "Az invokáció és ima mellett ellenőrizd a papság áldozati előírását." :
        `Komponensek: ${componentText(spell, state.specialization)}. Ellenőrizd a célpontot, a hatótávot és a helyzeti feltételeket.`}</p>
      <label className="confirmation"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} /> A feltételek teljesülnek.</label>
      {error && !prayer && <p className="error" role="status">{error}</p>}
      <footer className="cast-actions"><button type="button" onClick={close}>Mégsem</button><button className="hot" disabled={!allow}>{prayer ? "Ima rögzítése" : "Varázslás indítása"}</button></footer>
    </form>
  </dialog>;
}

export function Result({entry, close}) {
  const success = entry.outcome.endsWith("success");
  return <section className={`result ${success ? "success" : "failure"}`} role="status">
    <header><span aria-hidden="true">{success ? "✓" : "×"}</span><h2>{labels[entry.outcome]}</h2>
      <button type="button" className="icon-button" aria-label="Eredmény bezárása" onClick={close}><X size={18}/></button></header>
    <div className="paper"><strong>{entry.spellName}</strong><p>Felhasznált esszencia: <b>{entry.spent} Ep</b> · {entry.roll == null ? "KM-döntés" : `Dobás: ${entry.roll === 100 ? "00" : entry.roll} / ${entry.target}`}</p>
      <p>{entry.effect}</p>{entry.pending && <p><b>Függőben lévő KM-elbírálás</b></p>}</div>
  </section>;
}
