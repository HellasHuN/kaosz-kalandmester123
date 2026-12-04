import independentCover from "./independent-assets/sigil-vault.webp";
import independentBackdrop from "./independent-ui/vault.webp";
import { editionFields } from "./editionParameters.js";
import { airSpellsById } from "../alabastrom/rules.js";
import { BookOpen, Droplets, Flame, Gem, Hourglass, Leaf, Mountain, Skull, Sun } from "lucide-react";
import AlabastromCodex from "../alabastrom/AlabastromCodex.jsx";
import { useEffect, useRef, useState } from "react";
import { availableMagicEp, magicLimits, readDamageDice, spellAccess } from "../magiaSzabalyok.js";
import { readMagic } from "../magiaSzabalyok.js";
import { readPercentileRoll } from "../teszt/dice.js";
import { codexEdition, editionArtwork } from "./codexEditions.js";
import { adjudicateCast, canGrantFormula, catalog, castPreview, codexOrder, codexStatus, getRows, grantFormula,
  workshopForms, requestFormula, resolveCast } from "./workshop.js";
import PathWorkspace from "./PathWorkspace.jsx";
import { maxHealth } from "../eletero.js";
import { readFight } from "../harc/fight.js";
import { hasteAt } from "../harc/effects.js";
import { SpellDetails } from "../Magia.jsx";
import { freeEnergyStatus, freeMagicTrial, wildEnergyStatus, spellCost } from "../magiaSzabalyok.js";
import book from "./independent-assets/open-grimoire.webp";
import { spellArt, codexArt, spellText } from "./standaloneArtwork.js";
import "./MagicWorkshop.css";
import "./PathWorkspace.css";

const colors = ["#eebe60", "#ccb489", "#ff653e", "#63bafd", "#eef1ff", "#c49d7c", "#84c367", "#cb8ce6", "#acb4e6", "#95d6b4", "#ecc97d"];
const outcomes = { success: "Sikeres varázslás", failure: "Sikertelen varázslás", "critical-failure": "Katasztrofális rontás" };
const editionThemes = {
  Kódexfüggetlen: [BookOpen, "Kódexfüggetlen mágia", "#97805e", "#211b17"],
  Skarlát: [Flame, "Tűzmágia", "#ff9668", "#310e0c"],
  Azúr: [Droplets, "Vízmágia", "#74b7e6", "#0a243b"],
  Gránit: [Mountain, "Földmágia", "#c49d7c", "#2e1d14"],
  Smaragd: [Leaf, "Természetmágia", "#a0d080", "#102a1e"],
  Fekete: [Skull, "Feketemágia", "#d9a5e9", "#1d1027"],
  Ezüst: [Hourglass, "Időmágia", "#ccd5fc", "#171b38"],
  Kígyókő: [Gem, "Tudatmágia", "#93d6b4", "#12282b"],
  Arany: [Sun, "Jóslás és érzékelés", "#ecc97d", "#312413"],
};
const forms = { academic: "Akadémikus mágia", sacred: "Szakrális mágia", free: "Szabadmágia", wild: "Vadmágia", practical: "Rigmusok és mondókák" };

function artwork(spell) {
  const edition = codexEdition(spell.codex);
  return spellArt(spell) ?? (edition ? editionArtwork(edition, spell.id) : book);
}

function costLabel(cost) {
  if (!cost) return "—";
  if (cost.kind === "fixed") return `${cost.amount} Ep`;
  if (cost.kind === "approvedEp") return `≥ ${cost.min} Ep`;
  if (cost.kind === "targetVariant") return `${cost.self.ep} / ${cost.other.ep} Ep`;
  if (cost.kind === "perUnit") return `${cost.amount} Ep / ${cost.unit}`;
  return cost.label ?? "Változó";
}

function rollPercentile() {
  return Math.floor(Math.random() * 100) + 1;
}

function CodexStrip({ codex, onChange }) {
  const strip = useRef(null);
  useEffect(() => {
    const node = strip.current;
    function wheel(event) {
      if (event.ctrlKey || event.deltaX || !event.deltaY) return;
      const max = node.scrollWidth - node.clientWidth;
      if (event.deltaY < 0 ? node.scrollLeft <= 0 : node.scrollLeft >= max - 1) return;
      event.preventDefault();
      node.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, []);
  return <nav ref={strip} className="mw-codices" aria-label="Kódexek">
    {codexOrder.map((name, index) => <button type="button" key={name} aria-pressed={codex === name}
      style={{ "--codex-color": colors[index] }} onClick={() => onChange(name)}>
      <span className="mw-book-icon" aria-hidden="true"><i /><i /></span><span className="mw-codex-label">{name}</span>
    </button>)}
  </nav>;
}

function Outcome({ record }) {
  return <p className="mw-outcome" data-outcome={record.outcome} role="status">
    <strong>{outcomes[record.outcome] ?? record.outcome}</strong>{record.roll != null && <><br />Dobás {record.roll} · Célszám {record.target}</>}
    <br />{record.status === "pending" ? "KM elbírálására vár" : `${record.epLoss ?? record.ep ?? ((record.previousEp ?? 0) - (record.remainingEp ?? 0))} Ep elszámolva`}
    {record.linkedSpellId && <><br />Kapcsolódó formula: {catalog.find(spell => spell.id === record.linkedSpellId)?.name} · {record.delay} szegmens</>}
    {record.delayedBy && <><br />Késleltetve · {record.delayedBy} szegmens</>}
    {record.embeddedRoll != null && <><br />Beépített rontás · {record.embeddedRoll} / {record.embeddedTarget}</>}
    {record.ownFp > 0 && <><br />Saját forrás · {record.ownFp} Fp</>}
    {record.externalFp > 0 && <><br />Külső forrás · {record.externalFp} Fp</>}
    {record.overflowFp > 0 && <><br />Túlcsordulás · {record.overflowFp} saját Fp-veszteség</>}
    {record.consequence && <><br />{record.consequence}</>}
    {record.status !== "pending" && (record.outcome === "success" || /sikeres létrehozási próba|Kézzel elbírált siker|Kézi KM/.test(record.outcome)) &&
      record.formulaResult?.detail && <><br />{record.formulaResult.detail}</>}
  </p>;
}

function Casting({ character, magic, spell, form, km, update, editionRules, combatClock }) {
  const healer=spell.id==="official:sebgyogyitas", haste=spell.id==="official:gyorsitas";
  const linkedSpell=healer||haste;
  const reservation = magic.acquisitions.find(entry => entry.form === "sacred" && entry.spellId === spell.id);
  const [values, setValues] = useState({ units: reservation?.units ?? "",
    selfEffect: true, healedDice:"", shieldPassed:false,
    target: reservation?.target ? (reservation.target.self ? "self" : "other") : "",
    kg: reservation?.target?.kg ?? "", approvedEp: reservation?.parameters?.approvedEp ?? "",
    approvedDifficulty: reservation?.parameters?.approvedDifficulty ?? "", reference: reservation?.parameters?.referenceSpellId ?? "",
    conditions: false, fp: false, manual: "", damage: "", overflow: false, embeddedRoll: "", externalFp: "0", contact: false });
  const [editionValues, setEditionValues] = useState(reservation?.parameters?.editionValues ?? {});
  const level = character.skills?.[form === "sacred" ? "Elhivatottság*" : "Mágiahasználat (akadémikus)"] ?? 0;
  const rulesFields = editionRules ? editionFields(spell, level, editionValues) : [];
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const damageDice = readDamageDice(values.damage, Number(values.units));
  const context = { testAccess: true, editionRules, damageDice, ...(editionRules && { editionValues }),
    units: Number(values.units), approvedEp: values.approvedEp === "" ? undefined : Number(values.approvedEp),
    approvedDifficulty: Number(values.approvedDifficulty), referenceSpellId: values.reference,
    target: values.target ? { self: values.target === "self", kg: Number(values.kg) } : undefined,
    conditionsConfirmed: values.conditions, fpConfirmed: values.fp, overflowApproved: values.overflow, blackExternalFp: Number(values.externalFp), blackContact: values.contact, km,
  };
  const preview = castPreview(character, magic, spell, form, context);
  const record = magic.castingLog.find(item => item.id === attempt);
  const pending = magic.castingLog.some(item => item.spellId === spell.id && (item.form ?? "academic") === form && item.status === "pending");
  const access = spellAccess(character, magic, spell, form, context);
  const requesting = form === "sacred" && access.needsAcquisition && !access.recorded;
  const ep = spell.ep;
  const air = airSpellsById.get(spell.id)?.input;
  const field = key => ({ value: values[key], onChange: event => setValues({ ...values, [key]: event.target.value }) });
  const confirm = key => ({ checked: values[key], onChange: event => setValues({ ...values, [key]: event.target.checked }) });

  function submit(roll, manual = false, auto = false) {
    const healingDice = healer && values.shieldPassed && values.units ? readDamageDice(values.healedDice, Number(values.units)) : null;
    if (healer && values.selfEffect && values.shieldPassed && !healingDice) {
      setError("A gyógyításhoz add meg a befizetett k6-ok eredményét.");
      return;
    }
    if (lock.current || pending || requesting || (editionRules && values.damage.trim() && !damageDice)) return;
    lock.current = true;
    const id = crypto.randomUUID();
    const embeddedRoll = preview.embeddedTarget == null || manual ? undefined
      : auto ? rollPercentile() : readPercentileRoll(values.embeddedRoll);
    const fpd = preview.blackFp?.fp;
    const fpDice = !manual && typeof fpd === "object"
      ? Array.from({ length: fpd.count }, () => Math.floor(Math.random() * fpd.sides) + 1) : undefined;
    const attempt = { id, roll, manual, embeddedRoll, fpDice, recordedAt: new Date().toISOString() };
    const next = update((previous, current) => {
      const result = resolveCast(current, previous, spell, form, context, attempt);
      if (!linkedSpell || !values.selfEffect || result === previous) return result;
      const last = result.castingLog?.at(-1);
      if (last?.id !== id) return result;
      const combatEffect = { spell:spell.id, target:"self", clock:combatClock?.id ? combatClock : null,
        ...(healingDice && {heal:healingDice.reduce((sum,n)=>sum+n,0)}) };
      return { ...result, castingLog:[...result.castingLog.slice(0,-1),{...last,combatEffect}] };
    });
    if (next) {
      setAttempt(id);
      setError("");
    } else {
      lock.current = false;
      setError("Ellenőrizd a dobást és a varázslási feltételeket.");
    }
  }

  return <section className="mw-casting" aria-label="Varázslási panel">
    <h3>{requesting ? "Szakrális kikérés" : "Létrehozási próba"}</h3>
    <div className="mw-parameters">
      {rulesFields.filter(field => km || field.key !== "disruption").map(field => {
        const current = editionValues[field.key] ?? field.initial;
        const change = value => setEditionValues(previous => ({ ...previous, [field.key]: value }));
        return <label key={field.key}>{field.label}
          {field.options ? <select value={String(current ?? "")} onChange={event =>
            change(field.options.find(([value]) => String(value) === event.target.value)?.[0])}>
            {field.options.map(([value, label]) => <option key={String(value)} value={String(value)}>{label}</option>)}
          </select> : field.checkbox ? <input type="checkbox" checked={current} onChange={event => change(event.target.checked)} />
            : <input type={field.text ? "text" : "number"} value={current ?? ""} min={field.min} max={field.max}
              step={field.step ?? 1} maxLength={field.text ? 300 : undefined}
              onChange={event => change(field.text ? event.target.value : event.target.value === "" ? "" : Number(event.target.value))} />}
        </label>;
      })}
      {rulesFields.length === 0 && <>
      {(air || ep?.kind === "perUnit" || ep?.kind === "flight") && <label>{air?.label ?? `Mennyiség (${ep.unit ?? "perc"})`}
        {air?.choices ? <select {...field("units")}><option value="">Válassz</option>
          {air.choices.map((cost, index) => <option key={cost} value={index + 1}>
            {index === 0 ? "1 óra" : "3 óra"} · {cost} Ep</option>)}</select>
          : <input type="number" min="1" max={air?.max ?? ep.maxUnits} {...field("units")} />}</label>}
      {(ep?.kind === "targetVariant" || ep?.kind === "flight") && <label>Célpont
        <select {...field("target")}><option value="">Válassz</option><option value="self">Önmaga</option>
          <option value="other">Másik célpont</option></select></label>}
      {ep?.kind === "flight" && values.target === "other" && <label>Célpont tömege (kg)
        <input type="number" min="1" max="200" {...field("kg")} /></label>}
      {(ep?.kind === "approvedEp" || (km && ep?.kind === "variable" && !air)) && <label>{ep.label}
        <input aria-label="Befektetett Ep" type="number" min={ep.min ?? 0} max={ep.max} step={ep.step ?? 1} {...field("approvedEp")} /></label>}
      {ep?.kind === "epChoice" && <label>{ep.label}<select {...field("approvedEp")}><option value="">Válassz</option>
        {ep.choices.map(choice => <option key={choice.amount} value={choice.amount}>{choice.label}</option>)}</select></label>}
      {ep?.kind === "referenceEp" && <label>Hivatkozott formula<select {...field("reference")}><option value="">Válassz</option>
        {catalog.filter(item => item.codex === spell.codex && item.ep?.kind === "fixed").map(item =>
          <option key={item.id} value={item.id}>{item.name} · {item.ep.amount} Ep</option>)}</select></label>}
      {km && !Number.isInteger(spell.difficulty) && ep?.kind !== "targetVariant" &&
        <label>KM által jóváhagyott nehézség<input type="number" min="1" max="12" {...field("approvedDifficulty")} /></label>}
      </>}
    </div>
    {linkedSpell && !requesting && <div className="mw-parameters" aria-label="Mágia és Harc összekötése">
      <label>Célpont rögzítése<select value={values.selfEffect?"self":"manual"} onChange={event=>setValues({...values,selfEffect:event.target.value==="self"})}>
        <option value="self">Önmaga · automatikus rögzítés</option><option value="manual">Kézi elszámolás · nem módosítja a karaktert</option>
      </select></label>
      {combatClock?.id && <p>Kezdés: {combatClock.at}. szegmens · Sikeres létrejövés: {combatClock.at+(healer?4:2)}. szegmens.</p>}
      {haste && !combatClock?.id && <p>Indíts helyi jelenetet a Harc fülön az időzített hatás rögzítéséhez.</p>}
      {healer && values.selfEffect && <>
        <label className="mw-check"><input type="checkbox" {...confirm("shieldPassed")} /> Az esszenciapajzs nem akadályozta a gyógyítást</label>
        {values.shieldPassed && <label>Gyógyító k6-ok (szóközzel)<input inputMode="text" {...field("healedDice")} /></label>}
        {values.shieldPassed && Number.isSafeInteger(Number(values.units)) && Number(values.units)>=1 && Number(values.units)<=5 &&
          <button type="button" onClick={()=>setValues({...values,healedDice:Array.from({length:Number(values.units)},()=>1+Math.floor(Math.random()*6)).join(" ")})}>Gyógyító k6-ok dobása</button>}
      </>}
    </div>}
    <p className="mw-trial-stats">Ep-igény <strong>{preview.ep ?? "—"}</strong> · Nehézség <strong>{preview.difficulty ?? "—"}</strong> · Célszám <strong>{preview.target ?? "—"}</strong></p>
    {preview.edition && <dl className="mw-edition-quote">
      {[["Hatóidő", preview.edition.duration], ["Erő", preview.edition.power],
        ["Hatótávolság", preview.edition.range], ["Fp-igény", preview.edition.fpText],
        ["Hatás", preview.edition.effect || preview.edition.detail]].filter(([,value]) => value != null && value !== "")
        .map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>}
    {editionRules && spell.id === "official:sebokozas" && <label>Kézi sebzésdobás (opcionális, d6)
      <input inputMode="numeric" {...field("damage")} />
      {values.damage.trim() && !damageDice && <small>Adj meg a sebzéskockák számának megfelelő 1–6 közötti értékeket.</small>}
    </label>}
    {editionRules && km && spell.codex === "Fekete" && preview.ep > magicLimits(character).release &&
      <label className="mw-check"><input type="checkbox" {...confirm("overflow")} />
        KM jóváhagyja a túlcsordulást ({preview.ep * 2} saját Fp)</label>}
    {preview.componentFree && <p>A szakosodás miatt az anyagi komponens elhagyható.</p>}
    <label className="mw-check"><input type="checkbox" {...confirm("conditions")} /> A feltételeket és komponenseket ellenőriztem</label>
    {preview.blackFp?.source === "mixed" && <div className="mw-parameters">
      <label>Külső Fp (0 = saját forrás)<input type="number" min="0"
        max={preview.blackFp.externalLimit ?? preview.blackFp.maximum} {...field("externalFp")} /></label>
      {Number(values.externalFp) > 0 && <label className="mw-check"><input type="checkbox" {...confirm("contact")} /> A külső forrás elérhető és érintkezik</label>}
    </div>}
    {(Boolean(spell.fp) || preview.blackFp) && <label className="mw-check"><input type="checkbox" {...confirm("fp")} />
      {preview.blackFp ? `A ${preview.blackFp.fpText} Fp költség és a forrás jóváhagyva` : `A külön ${spell.fp} Fp elszámolva`}</label>}
    {!record && preview.reasons.length > 0 && <p className="mw-muted">{preview.reasons.join(" ")}</p>}
    {requesting ? <button type="button" disabled={!values.conditions} onClick={() => {
      const saved = update((previous, current) => requestFormula(current, previous, spell, context));
      setError(saved ? "" : "A kikéréshez ellenőrizd az Ep-igényt és a szabad keretet.");
    }}>Kikérés rögzítése</button> : <form className="mw-roll" onSubmit={event => {
      event.preventDefault();
      submit(readPercentileRoll(values.manual));
    }}>
      <label>Kézi k100<input inputMode="numeric" maxLength={3} required {...field("manual")} /></label>
      {preview.embeddedTarget != null && <label>A beépített rontás k100 dobása · {preview.embeddedTarget} célszám
        <input inputMode="numeric" maxLength={3} required {...field("embeddedRoll")} /></label>}
      <button type="submit" disabled={!preview.ready || !!record || pending}>Kézi dobás rögzítése</button>
      <button type="button" disabled={!preview.ready || !!record || pending} onClick={() => submit(rollPercentile(), false, true)}>Automatikus k100</button>
    </form>}
    {km && !requesting && <button type="button" disabled={!!record || pending || !values.conditions}
      onClick={() => submit(null, true)}>Dobás nélküli KM-siker rögzítése</button>}
    {error && <p role="alert">{error}</p>}
    {record && <Outcome record={record} />}
    {pending && !record && <p>Függő KM-eldöntés a Mágiaelőzményekben.</p>}
    {record && !pending && <button type="button" onClick={() => {
      lock.current = false;
      setAttempt(null);
      setValues({ ...values, manual: "" });
    }}>Új próba</button>}
  </section>;
}

function sacredStatus(access) {
  if (!access.needsAcquisition) return "Közvetlenül elmondható ima";
  return access.recorded ? "Kikért varázslat" : "Kikérhető varázslat";
}

function SpellCard({ row, character, magic, form, km, creation, update, editionRules, combatClock }) {
  const { spell, access } = row;
  const [casting, setCasting] = useState(false);
  const preview = castPreview(character, magic, spell, form, { testAccess: !creation });
  return <div className="mw-detail">
    <div className="mw-spell-hero">
      <img src={artwork(spell)} alt="" width="122" height="96" />
      <div><h3>{spell.name}</h3><span className="mw-tag">{spell.type}</span>
        {spell.note && <p>{spell.note}</p>}
        <p>{form === "sacred" ? sacredStatus(access) : row.understood ? "Ismert formula" : "Elsajátításra vár"}</p>
      </div>
    </div>
    <div className="mw-actions"><span>Ep-igény<br /><strong>{costLabel(spell.ep)}</strong></span>
      {(!creation && (form === "sacred" || access.recorded || access.temporary)) ? <button type="button" className="mw-cast-button" aria-expanded={casting}
        onClick={() => setCasting(!casting)}>{casting ? "Panel bezárása" : "✧ Varázslás"}</button>
        : (km || (creation && form === "academic" && access.allowed)) && !access.recorded ? <button type="button"
          onClick={() => update((previous, current) => grantFormula(current, previous, spell, km || creation))}>
          {creation ? "KM jóváhagyása (TESZT)" : "Elsajátítás rögzítése (KM)"}</button>
          : <span>Elsajátítás szükséges</span>}
      <span>Smaragd Tábla<br /><strong>{preview.target == null ? "Paraméterfüggő" : `${preview.target}% sikeresély`}</strong></span>
    </div>
    {casting && <Casting {...{ character, magic, spell, form, km, update, editionRules, combatClock }} />}
    {[
      ["Dobás és sikeresély", `Smaragd Tábla · ${preview.level}. szint · célszám: ${preview.target ?? "paraméterfüggő"}`],
      ["Komponensek", spell.components ?? "—"],
      ["Feltételek", [spell.requiredSkill, form === "sacred" ? "Kódexengedély és kikérés" : "Megtanult formula és elegendő Ep",
        spell.fp ? `${spell.fp} Fp` : null].filter(Boolean).join(" · ")],
      ["Hatás", spellText(spell, editionRules) ?? `Erő: ${spell.power ?? "helyzettől függ"} · A hatás leírása az Alapkönyv ${spell.page}. oldalán.`],
      ["Részletes leírás", `Hatótáv: ${spell.range ?? "—"} · Hatóidő: ${spell.duration ?? "—"} · Elmondás: ${spell.castTime ?? "—"} · Alapkönyv, ${spell.page}. oldal`],
    ].map(([label, value]) => <details key={label}><summary>{label}</summary><p>{value}</p></details>)}
  </div>;
}

export default function MagicWorkshop({ character, combatClock, codex: selectedCodex = codexOrder[0], onCodex, km = false, editing = false, creation = false, onUpdate, onResources }) {
  const magic = { castingLog: [], ...readMagic(character) };
  const paths = workshopForms(character, magic);
  const [choice, setForm] = useState(null);
  const form = paths.includes(choice) ? choice : paths[0];
  const wild = form === "wild";
  const effectPath = wild || form === "free";
  const effectsField = wild ? "wildEffects" : "freeEffects";
  const bookPath = form === "academic" || form === "sacred";
  const codex = bookPath ? selectedCodex : codexOrder[0];
  const ownView = codex !== codexOrder[0];
  const airView = codex === "Alabástrom";
  const edition = editionThemes[codex];
  const independent = codex === "Kódexfüggetlen";
  const cover = independent ? independentCover : edition && codexArt(codex);
  const theme = edition && { "--book-accent": edition[2], "--book-shadow": edition[3],
    "--book-cover": cover ? `url("${cover}")` : undefined,
    "--book-backdrop": independent ? `url("${independentBackdrop}")` : undefined };

  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [filters, setFilters] = useState(false);
  const [known, setKnown] = useState(false);
  const [selected, setSelected] = useState(null);
  const [reviewError, setReviewError] = useState("");
  const [resourceError, setResourceError] = useState("");
  const all = getRows(character, magic, { form, codex, km, testAccess: !creation });
  const types = [...new Set(all.map(row => row.spell.type))].sort((a, b) => a.localeCompare(b, "hu"));
  const rows = getRows(character, magic, { query, codex, type, known: form !== "free" && known, form, km, testAccess: !creation })
    .filter(row => form !== "sacred" || !known || row.access.recorded)
    .sort((a, b) => Number(b.understood) - Number(a.understood));
  const missing = codexStatus(codex) === "missing";
  const selectedRow = rows.find(({ spell }) => spell.id === selected);
  const limits = magicLimits(character);

  function update(action) {
    if (!onUpdate || action(magic, character) === magic) return false;
    onUpdate((current, previous) => action(previous, current));
    return true;
  }

  function changeCodex(next) {
    onCodex(next);
    setType("");
    setSelected(null);
  }

  const customPath = effectPath || form === "sacred";
  const selector = <label>Mágiaút<select value={form} onChange={event => { setForm(event.target.value); changeCodex(codex); }}>
        {paths.map(key => <option key={key} value={key}>{forms[key]}</option>)}
      </select></label>;
  const resources = <dl className="mw-resources">
      {[["Aktív Ep", magic.activeEp], ["Esszenciapajzs", magic.shield], ["Felszabadítható Ep", limits.release],
        ["Szabad Ep", availableMagicEp(character, magic)]].map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}
    </dl>;
  const effects = effectPath && <section className="mw-settings mw-effects">
      {wild && <>
        <p>Az Esszenciakontroll szintjét a Smaragd Táblán kell a hatás nehézségével összevetni.</p>
        <details><summary>Visszahatás és túlcsordulás</summary>
          <p>Sikertelen varázsláskor a tervezett hatás Ep-je elvész. A visszahatást a Mesélő a Spontán Mágia Táblázat alapján állapítja meg. A spontán kitöréshez külön sorspróba tartozik.</p>
          <p>A Varázserő maximuma feletti hatás túlcsordulást igényel. Az esszenciaszörnyek a próba eredményétől függetlenül támadnak. Az esszenciaörvény érzékeléséhez 7. szintű Zónaérzékelés szükséges.</p>
        </details>
      </>}
      <h3>KM által elbírált hatások</h3>
      {!magic[effectsField]?.length && <p>Még nincs jóváhagyott saját hatás.</p>}
      {(magic[effectsField] ?? []).map(effect => <p key={effect.id}><strong>{effect.name}</strong> · {effect.description}
        {" · "}{effect.ep} Ep · Nehézség: {effect.difficulty}
        {!wild && <> · Célszám: {freeMagicTrial(character, effect.difficulty).target ?? "KM"}</>}
        {" "}{(wild ? wildEnergyStatus : freeEnergyStatus)(character, magic, effect.ep)?.reasons.join(" ")}
        {wild && km && editing && <button type="button" onClick={() => update(previous => ({
          ...previous, wildEffects: previous.wildEffects.filter(item => item.id !== effect.id),
        }))}>Hatás törlése</button>}</p>)}
      {km && editing && <form className="mw-parameters" onSubmit={event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const effect = { id: crypto.randomUUID(), name: fields.get("name").trim(), description: fields.get("description").trim(),
          difficulty: Number(fields.get("difficulty")), ep: Number(fields.get("ep")) };
        if (effect.name && effect.description && update(previous => ({ ...previous, [effectsField]: [...(previous[effectsField] ?? []), effect] }))) event.currentTarget.reset();
      }}>
        <label>Hatás neve<input name="name" required /></label><label>Hatás leírása<textarea name="description" required /></label>
        <label>Végleges nehézség<input name="difficulty" type="number" min="1" required /></label>
        <label>Végleges Ep-igény<input name="ep" type="number" min="0" step="any" required /></label>
        <button>{wild ? "Vadmágikus" : "Szabadmágikus"} hatás hozzáadása</button>
      </form>}
    </section>;
  function openReservation(id) {
    setQuery("");
    setType("");
    setKnown(false);
    setSelected(id);
    requestAnimationFrame(() => document.getElementById("mw-selected-spell")?.scrollIntoView({ block: "start" }));
  }

  const catalogFilters = <>
    {customPath && <h2 className="path-catalog-title">{form === "sacred" ? "A papság varázslatai" : "Hatásminták"}</h2>}
    <div className="mw-toolbar">
      <input type="search" aria-label="Varázslat keresése" placeholder="Varázslat keresése…" value={query}
        onChange={event => setQuery(event.target.value)} />
      <button type="button" aria-expanded={filters} onClick={() => setFilters(!filters)}>Szűrő{type && " •"}</button>
      {form !== "free" && <div className="mw-toggle" role="group" aria-label="Ismertség">
        <button type="button" aria-pressed={!known} onClick={() => setKnown(false)}>Mind</button>
        <button type="button" aria-pressed={known} onClick={() => setKnown(true)}>{form === "sacred" ? "Kikért" : "Ismert ★"}</button>
      </div>}
    </div>
    {filters && <label className="mw-type">Varázslattípus<select value={type} onChange={event => setType(event.target.value)}>
      <option value="">Minden típus</option>{types.map(value => <option key={value}>{value}</option>)}
    </select></label>}
  </>;
  const resourceEditor = (creation || editing) && onResources && <form className="mw-parameters" aria-label="Mágiaerőforrások szerkesztése"
      onSubmit={event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const resources = Object.fromEntries(["activeEp", "shield"].map(key => {
          const text = fields.get(key);
          return [key, text === "" ? null : Number(text)];
        }));
        setResourceError(onResources(resources) || "");
      }}>
      <label>Aktuális aktív Ep<input name="activeEp" type="number" min="0" max={km ? undefined : limits.activeEp} step="any" defaultValue={magic.activeEp ?? ""} /></label>
      <label>Aktuális Esszenciapajzs<input name="shield" type="number" min="0" max={km ? undefined : limits.shield} step="any" defaultValue={magic.shield ?? ""} /></label>
      <button type="submit">{form === "free" ? "Alkalmazás" : "Mágiaerőforrások alkalmazása"}</button>
      {resourceError && <p role="alert">{resourceError}</p>}
    </form>;

  return <section className="mw" data-path={form} data-codex-view={ownView ? codex : undefined}>
    <header className="mw-title"><h1>Mágia</h1></header>
    {!ownView && (customPath ? <PathWorkspace {...{ character, magic, limits, form, selector, resources, effects }}
      onReservation={{ allowed: new Set(all.map(row => row.spell.id)), open: openReservation }} /> : <section className="mw-hero">
      <img src={book} width="160" height="106" alt="" />
      <div><h2>{forms[form]}</h2>{bookPath && <p>Választott kódex <strong>{codex}</strong></p>}<p>{character.name}</p></div>
      {selector}
    </section>)}
    {bookPath && <CodexStrip codex={codex} onChange={changeCodex} />}
    {!ownView && <>
    {!customPath && resources}
    {form !== "free" && catalogFilters}
    </>}
    {form !== "free" && resourceEditor}
    {km && editing && <details className="mw-settings"><summary>KM-beállítások</summary>
      {km && <label className="mw-type">Akadémikus szakosodás (TESZT)
        <select value={magic.academicSpecialization?.codex ?? ""} onChange={event => {
          const value = event.target.value;
          update(previous => ({ ...previous, academicSpecialization: value ? { codex: value } : null }));
          setSelected(null);
        }}><option value="">Nincs szakosodás</option>
          {codexOrder.slice(2).map(name => <option key={name}>{name}</option>)}
        </select>
      </label>}
      {km && <label className="mw-type">Kódexen kívüli formula engedélyezése
        <select value="" onChange={event => {
          const spell = catalog.find(item => item.id === event.target.value);
          if (spell) update((previous, current) => grantFormula(current, previous, spell, km));
        }}><option value="">Válassz formulát</option>
          {catalog.filter(spell => !spellAccess(character, magic, spell, "academic").allowed &&
              canGrantFormula(character, magic, spell))
            .map(spell => <option key={spell.id} value={spell.id}>{spell.name} · {spell.codex}</option>)}
        </select>
      </label>}
    </details>}
    <button className="mw-history-link" type="button" onClick={() => {
      const history = document.getElementById("magiaelozmenyek");
      history.open = true;
      history.scrollIntoView();
    }}>Mágiaelőzmények</button>
    {form === "free" && catalogFilters}
    {ownView ? <AlabastromCodex paths={paths} labels={forms} key={codex + form} character={character} form={form} setForm={setForm} testAccess={!creation}
      {...(!airView && {
        entries: catalog.filter(spell => spell.codex === codex)
          .map(spell => ({ ...spell, effect: spellText(spell, true) })),
        title: codex === "Kódexfüggetlen" ? "Kódexfüggetlen mágia" : `${codex} kódex`,
        icon: edition?.[0], school: edition?.[1], theme, artwork, labelCost: costLabel,
      })}
      preview={spell => castPreview(character, magic, catalog.find(item => item.id === spell.id) ?? spell, form, { testAccess: !creation })}
      renderCasting={(formula, access) => {
        const spell = catalog.find(item => item.id === formula.id) ?? formula;
        return <SpellCard editionRules={!airView} key={spell.id + form} row={{ spell, access, understood: access.recorded || access.temporary }}
          {...{ character, magic, form, km, creation, update, combatClock }} />;
      }} /> : <div className="mw-catalog-layout">
    <div className="mw-catalog-index" data-scroll-catalog={!ownView}>
    <div className="mw-columns" aria-hidden="true"><span>Varázslat</span><span>Nehézség</span><span>Ep-igény</span><span /></div>
    {missing ? <p>A kódexhez még nincs ellenőrzött adatmodul.</p> : rows.length === 0 && <p>{form === "practical" ? "Nincs megtanult rigmus vagy használható mondóka-pergamen." : "Nincs megjeleníthető varázslat."}</p>}
    <ul className="mw-spells" aria-label="Varázslatok" tabIndex={ownView ? undefined : 0}>
      {rows.map(row => {
        const { spell } = row;
        const expanded = selected === spell.id;
        return <li key={spell.id} className={expanded ? "mw-expanded" : undefined}>
          <button type="button" className="mw-row" aria-expanded={expanded} onClick={() => setSelected(expanded ? null : spell.id)}>
            <span className="mw-row-name"><img src={artwork(spell)} alt="" loading="lazy" width="42" height="42" />
              <span><strong>{spell.name} {row.understood && !effectPath && (form !== "sacred" || row.access.recorded) && <span className="mw-star" aria-label="Ismert">★</span>}</strong>
                <small>{spell.codex} · {form === "sacred" ? sacredStatus(row.access) : row.access.temporary ? "Ismert (TESZT)" : effectPath ? "Hatásminta" : row.access.fromScroll ? "Birtokolt pergamen" : row.understood ? "Ismert" : "Elsajátításra vár"}</small></span></span>
            <span>{(effectPath ? spellCost(spell, form).difficulty : spell.difficulty) ?? "—"}</span><span>{form === "free" && spell.ep?.kind === "fixed" ? `${spellCost(spell, form).ep} Ep` : costLabel(spell.ep)}</span><span aria-hidden="true">{expanded ? "⌃" : "⌄"}</span>
          </button>

        </li>;
      })}
    </ul>
    </div>
    {selectedRow && <div className="mw-selected-detail" id="mw-selected-spell">
      {!bookPath ? <SpellDetails key={selectedRow.spell.id + form} spell={selectedRow.spell}
        {...{ character, magic, form }} gm={km} editing={false} /> : <SpellCard key={`${selectedRow.spell.id}:${form}`} row={selectedRow} {...{ character, magic, form, km, creation, update, combatClock }} />}
    </div>}
    </div>}
    {form === "free" && resourceEditor && <section className="mw-free-resources" aria-label="Mágiaerőforrások">
      <h3>Mágiaerőforrások</h3>{resourceEditor}
    </section>}
    {!creation && combatClock && <p className="mw-muted" aria-label="Közös életerő">
      Életerő: {character.currentFp ?? maxHealth(character)} / {maxHealth(character)} ÉP
      {hasteAt(readFight(character,combatClock),combatClock.at)>0 && " · Gyorsítás aktív"}
    </p>}
    <details className="mw-history" id="magiaelozmenyek">
      <summary>Mágiaelőzmények ({magic.castingLog.length})</summary>
      {[...magic.castingLog].reverse().map(record => <article key={record.id}>
        <h3>{record.spellName}</h3><Outcome record={record} />
        {record.status === "pending" && km && <form className="mw-parameters" onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          setReviewError(update((previous, current) => adjudicateCast(current, previous, record.id, Number(fields.get("loss")),
            String(fields.get("reason")), km)) ? "" : "Ellenőrizd az Ep-keretet és a következményt.");
        }}>
          <label>KM Ep-veszteség<input name="loss" type="number" min="0" required /></label>
          <label>Következmény<input name="reason" maxLength="1000" required /></label>
          <button type="submit">KM elbírálás rögzítése</button>
          {reviewError && <p role="alert">{reviewError}</p>}
        </form>}
      </article>)}
    </details>
  </section>;
}
