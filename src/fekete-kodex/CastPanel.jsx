import React, { useEffect, useRef, useState } from 'react';
import { byId, slug } from './catalog.js';
import { castBlock, castingTarget, fpLabel, parameterDefaults, parameterFields, quote, releaseLimit, rituals } from './rules.js';

function Fields({ spell, values, update }) {
  return parameterFields(spell).map(field => <label className="form-field" key={field.key}>
    <span>{field.label}</span>
    {field.options ? <select aria-label={field.label} value={values[field.key]} onChange={event => update(field.key, event.target.value)}>
      {field.options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select> : <input aria-label={field.label} type="number" min={field.min} max={field.max} value={values[field.key]} onChange={event => update(field.key, event.target.value)} />}
  </label>);
}

export function CastPanel({ spell, character, close, cast, prepare }) {
  const modal = useRef(null);
  const [values, setValues] = useState(() => parameterDefaults(spell));
  const [mode, setMode] = useState('auto');
  const [roll, setRoll] = useState('');
  const [embeddedRoll, setEmbeddedRoll] = useState('');
  const [external, setExternal] = useState('0');
  const [contact, setContact] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [ritual, setRitual] = useState('0');
  const [disruption, setDisruption] = useState('0');
  const [decision, setDecision] = useState('success');
  const [error, setError] = useState('');
  const id = useRef(crypto.randomUUID());

  useEffect(() => { modal.current.showModal(); }, []);
  const nested = values.curse ? byId.get(values.curse) : null;
  let cost;
  let invalid = '';
  try { cost = quote(spell, values, character); } catch (problem) { invalid = `Érvénytelen érték: ${problem.message}.`; }
  const options = JSON.stringify(values);
  const sacred = character.path === 'sacred' && !spell.evilPrayer;
  const prepared = !sacred || character.prepared.some(item => item.key === slug(spell) && item.options === options && item.ep === cost?.ep);
  const block = cost ? castBlock(character, spell, cost, Number(external)) : invalid;
  const chance = cost ? castingTarget(character, cost.difficulty, ritual, disruption) : null;
  const overflowing = cost && cost.ep > releaseLimit(character);

  function submit(event) {
    event.preventDefault();
    try {
      if (!prepared) {
        prepare(spell, cost, options);
        setError('');
        return;
      }
      cast(spell, cost, { id: id.current, mode, roll, embeddedRoll, external, contact, overflow, decision, options, ritual, disruption });
    } catch (problem) { setError(problem.message); }
  }

  return <dialog className="cast-dialog frame" ref={modal} onCancel={event => { event.preventDefault(); close(); }}>
    <header className="modal-title"><h2>Varázslás – {spell.name}</h2><button className="icon-button" type="button" onClick={close} aria-label="Bezárás">×</button></header>
    <form className="parchment cast-form" onSubmit={submit}>
      {!prepared ? <p className="callout">Szakrális formula. Az invokáció ideje 1–3 perc, majd {cost ? cost.ep * 10 : '—'} szegmens könyörgés. Minden felhasználáshoz új ima szükséges.</p> : <>
        <fieldset><legend>Kérsz kockadobást?</legend><div className="mode-options">
          {[['auto', 'Automatikus'], ['manual', 'Kézi dobás'], ['none', 'Dobás nélkül']].map(([key, label]) =>
            <label key={key} className={mode === key ? 'chosen' : ''}><input type="radio" name="roll-mode" value={key} checked={mode === key}
              disabled={key === 'none' && !character.km} onChange={() => setMode(key)} />{label}</label>)}
        </div></fieldset>
        {mode === 'manual' && <label className="form-field">Dobás (01–99, 00)<input value={roll} onChange={event => setRoll(event.target.value)} required inputMode="numeric" maxLength={3} /></label>}
        {mode === 'manual' && nested && <label className="form-field">A rontás dobása<input value={embeddedRoll} onChange={event => setEmbeddedRoll(event.target.value)} required inputMode="numeric" maxLength={3} /></label>}
        {mode === 'none' && <label className="form-field">KM-döntés<select value={decision} onChange={event => setDecision(event.target.value)}><option value="success">Siker</option><option value="failure">Kudarc</option></select></label>}
      </>}
      <h3>Formula beállításai</h3>
      {prepared && <details className="casting-circumstances"><summary>Rituálé és körülmények</summary>
        <label className="form-field">Megszakítás nélküli rituálé<select value={ritual} onChange={event => setRitual(event.target.value)}>
          {rituals.map(([value, label]) => <option key={value} value={value}>{label}{value > 0 && ` (+${value})`}</option>)}
        </select></label>
        {character.km && <label className="form-field">Zavarás (célszámcsökkenés)<input type="number" min="0" max="99" value={disruption} onChange={event => setDisruption(event.target.value)} /></label>}
      </details>}
      <Fields spell={spell} values={values} update={(key, value) => {
        setValues(old => ({ ...old, [key]: value, ...(key === 'curse' ? { inner: parameterDefaults(byId.get(value)) } : {}) }));
        setError('');
      }} />
      {nested && <Fields spell={nested} values={values.inner ?? parameterDefaults(nested)} update={(key, value) =>
        setValues(old => ({ ...old, inner: { ...parameterDefaults(nested), ...old.inner, [key]: value } }))} />}
      {cost && <>
        {cost.source === 'mixed' && prepared && <label className="form-field">Külső forrásból felszabadított Fp<input type="number" min="0" max={cost.externalLimit ?? (typeof cost.fp === 'number' ? cost.fp : cost.fp.count * cost.fp.sides)} value={external} onChange={event => setExternal(event.target.value)} /></label>}
        {Number(external) > 0 && <label className="check"><input type="checkbox" checked={contact} onChange={event => setContact(event.target.checked)} />A könyv szerinti, személyes kontaktussal történő felszabadítás az elmondási idő alatt megtörtént.</label>}
        {overflowing && character.path === 'academic' && <label className="check"><input type="checkbox" checked={overflow} onChange={event => setOverflow(event.target.checked)} />Vállalom a túlcsordulást és a további {2 * cost.ep} Fp-veszteséget.</label>}
        <div className="cost-panel"><b>{cost.ep} Ep</b><b>{fpLabel(cost.fp)} Fp</b><span>Célszám {chance ?? 'KM'}</span></div>
        <p className="compact"><strong>Fp-forrás</strong> {({ self: 'saját', mixed: 'saját és szabályos külső forrás', target: 'a formula célpontja', permanent: 'maradandó főérték-levonás' })[cost.source]}</p>
        {cost.source === 'mixed' && typeof cost.fp === 'number' && !block &&
          <p className="compact">Saját Fp {cost.fp - Number(external)} · Felszabadított Fp {Number(external)}</p>}
        {cost.embedded && <p className="compact">Alap 30 Ep + 5 Fp · {cost.embedded.name} {cost.embedded.ep} Ep + {fpLabel(cost.embedded.fp)} Fp</p>}
        <p className="compact"><strong>Komponensek</strong> {spell.components} · <strong>Elmondás</strong> {spell.castTime}</p>
        {cost.effect && <p className="callout compact">{cost.effect}</p>}
        {prepared && <label className="check"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />A formula leírásában szereplő feltételeket ellenőriztem.</label>}
      </>}
      {prepared && confirmed && cost && !block && <button className="interrupt" type="button" onClick={() => {
        try { cast(spell, cost, { id: id.current, mode: 'interrupt', options, overflow }); }
        catch (problem) { setError(problem.message); }
      }}>Elmondás megkezdése, majd megszakítása</button>}
      {(error || block) && <p className="error" role="alert">{error || block}</p>}
      <footer className="modal-actions"><button type="button" className="metal-button" onClick={close}>Mégsem</button>
        <button className="primary" type="submit" disabled={Boolean(block) || !cost || (prepared && !confirmed)}>{prepared ? 'Varázslás indítása' : 'Varázslatkérő ima'}</button></footer>
    </form>
  </dialog>;
}
