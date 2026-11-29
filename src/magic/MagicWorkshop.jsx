import { useEffect, useRef, useState } from "react";
import { availableMagicEp, magicLimits, spellAccess } from "../magiaSzabalyok.js";
import KarakterlapElsoOldal from "../KarakterlapElsoOldal.jsx";
import Jartassagok from "../Jartassagok.jsx";
import Felszereles from "../Felszereles.jsx";
import { codexEdition, editionArtwork } from "./codexEditions.js";
import { adjudicateCast, canGrantFormula, catalog, castPreview, codexOrder, codexStatus, getRows, grantFormula,
  initialMage, requestFormula, resolveCast } from "./workshop.js";
import book from "./independent-assets/open-grimoire.webp";
import userIcon from "./sheet-theme/user-round.svg";
import skillsIcon from "./sheet-theme/swords.svg";
import equipmentIcon from "./sheet-theme/backpack.svg";
import magicIcon from "./sheet-theme/book-open.svg";
import "./MagicWorkshop.css";

const storageKey = "kaosz:magic-workshop:1";
const illustrations = import.meta.glob("./magic-*/*.webp", { query: "?url", import: "default", eager: true });
const images = new Map(Object.entries(illustrations).map(([path, url]) => [path.slice(2, -5), url]));
const folder = { Kódexfüggetlen: "independent", Skarlát: "scarlet", Azúr: "azure" };
const colors = ["#eebe60", "#ccb489", "#ff653e", "#63bafd", "#eef1ff", "#c49d7c", "#84c367", "#cb8ce6", "#acb4e6", "#95d6b4", "#ecc97d"];
const outcomes = { success: "Sikeres varázslás", failure: "Sikertelen varázslás", "critical-failure": "Katasztrofális rontás" };
const forms = { academic: "Akadémikus mágia", sacred: "Szakrális mágia" };

function artwork(spell) {
  const image = images.get(`magic-${folder[spell.codex]}/${spell.id.slice(9)}`);
  const edition = codexEdition(spell.codex);
  return image ?? (edition ? editionArtwork(edition, spell.id) : book);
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

const sheetPages = ["Karakter", "Jártasságok", "Felszerelés", "Mágia"];

const navigationIcons = [userIcon, skillsIcon, equipmentIcon, magicIcon];

function SheetNavigation({ page }) {
  return <nav className="mw-bottom" aria-label="Karakterlap">
    {sheetPages.map((label, index) => <a key={label} href={index === 3 ? "./?magia" : `./?magia&lap=${index + 1}`}
      aria-current={page === index + 1 ? "page" : undefined}>
      <img src={navigationIcons[index]} alt="" />
      <span>{index === 0 ? "Általános" : label}</span>
    </a>)}
  </nav>;
}

function initialSavedMagic(character) {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (stored && Number.isFinite(stored.activeEp) && Array.isArray(stored.acquisitions) &&
        Array.isArray(stored.castingLog)) return { ...character.magic, ...stored };
  } catch { /* A sérült vagy letiltott helyi tár helyett az induló állapot használható. */ }
  return character.magic;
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
      <span className="mw-book-icon" aria-hidden="true"><i /><i /></span>{name}
    </button>)}
  </nav>;
}

function Outcome({ record }) {
  return <p className="mw-outcome" data-outcome={record.outcome} role="status">
    <strong>{outcomes[record.outcome]}</strong><br />Dobás {record.roll} · Célszám {record.target}
    <br />{record.status === "pending" ? "KM elbírálására vár" : `${record.epLoss ?? record.ep} Ep elszámolva`}
    {record.consequence && <><br />{record.consequence}</>}
  </p>;
}

function Casting({ character, magic, spell, form, km, update }) {
  const reservation = magic.acquisitions.find(entry => entry.form === "sacred" && entry.spellId === spell.id);
  const [values, setValues] = useState({ units: reservation?.units ?? "",
    target: reservation?.target ? (reservation.target.self ? "self" : "other") : "",
    kg: reservation?.target?.kg ?? "", approvedEp: reservation?.parameters?.approvedEp ?? "",
    approvedDifficulty: reservation?.parameters?.approvedDifficulty ?? "", reference: reservation?.parameters?.referenceSpellId ?? "",
    conditions: false, fp: false, manual: "" });
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const context = {
    units: Number(values.units), approvedEp: values.approvedEp === "" ? undefined : Number(values.approvedEp),
    approvedDifficulty: Number(values.approvedDifficulty), referenceSpellId: values.reference,
    target: values.target ? { self: values.target === "self", kg: Number(values.kg) } : undefined,
    conditionsConfirmed: values.conditions, fpConfirmed: values.fp, km,
  };
  const preview = castPreview(character, magic, spell, form, context);
  const record = magic.castingLog.find(item => item.id === attempt);
  const pending = magic.castingLog.some(item => item.spellId === spell.id && item.form === form && item.status === "pending");
  const access = spellAccess(character, magic, spell, form);
  const requesting = form === "sacred" && access.needsAcquisition && !access.recorded;
  const ep = spell.ep;
  const field = key => ({ value: values[key], onChange: event => setValues({ ...values, [key]: event.target.value }) });
  const confirm = key => ({ checked: values[key], onChange: event => setValues({ ...values, [key]: event.target.checked }) });

  function submit(roll) {
    if (lock.current || pending || requesting) return;
    lock.current = true;
    const id = crypto.randomUUID();
    const next = update(previous => resolveCast(character, previous, spell, form, context,
      { id, roll, recordedAt: new Date().toISOString() }));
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
      {(ep?.kind === "perUnit" || ep?.kind === "flight") && <label>Mennyiség ({ep.unit ?? "perc"})
        <input type="number" min="1" max={ep.maxUnits} {...field("units")} /></label>}
      {(ep?.kind === "targetVariant" || ep?.kind === "flight") && <label>Célpont
        <select {...field("target")}><option value="">Válassz</option><option value="self">Önmaga</option>
          <option value="other">Másik célpont</option></select></label>}
      {ep?.kind === "flight" && values.target === "other" && <label>Célpont tömege (kg)
        <input type="number" min="1" max="200" {...field("kg")} /></label>}
      {(ep?.kind === "approvedEp" || (km && ep?.kind === "variable")) && <label>{ep.label}
        <input aria-label="Befektetett Ep" type="number" min={ep.min ?? 0} max={ep.max} step={ep.step ?? 1} {...field("approvedEp")} /></label>}
      {ep?.kind === "epChoice" && <label>{ep.label}<select {...field("approvedEp")}><option value="">Válassz</option>
        {ep.choices.map(choice => <option key={choice.amount} value={choice.amount}>{choice.label}</option>)}</select></label>}
      {ep?.kind === "referenceEp" && <label>Hivatkozott formula<select {...field("reference")}><option value="">Válassz</option>
        {catalog.filter(item => item.codex === spell.codex && item.ep?.kind === "fixed").map(item =>
          <option key={item.id} value={item.id}>{item.name} · {item.ep.amount} Ep</option>)}</select></label>}
      {km && !Number.isInteger(spell.difficulty) && ep?.kind !== "targetVariant" &&
        <label>KM által jóváhagyott nehézség<input type="number" min="1" max="12" {...field("approvedDifficulty")} /></label>}
    </div>
    <p className="mw-trial-stats">Ep-igény <strong>{preview.ep ?? "—"}</strong> · Nehézség <strong>{preview.difficulty ?? "—"}</strong> · Célszám <strong>{preview.target ?? "—"}</strong></p>
    {preview.componentFree && <p>A szakosodás miatt az anyagi komponens elhagyható.</p>}
    <label className="mw-check"><input type="checkbox" {...confirm("conditions")} /> A feltételeket és komponenseket ellenőriztem</label>
    {spell.fp > 0 && <label className="mw-check"><input type="checkbox" {...confirm("fp")} /> A külön {spell.fp} Fp elszámolva</label>}
    {!record && preview.reasons.length > 0 && <p className="mw-muted">{preview.reasons.join(" ")}</p>}
    {requesting ? <button type="button" disabled={!values.conditions} onClick={() => {
      const saved = update(previous => requestFormula(character, previous, spell, context));
      setError(saved ? "" : "A kikéréshez ellenőrizd az Ep-igényt és a szabad keretet.");
    }}>Kikérés rögzítése</button> : <form className="mw-roll" onSubmit={event => {
      event.preventDefault();
      submit(Number(values.manual));
    }}>
      <label>Kézi k100<input type="number" min="1" max="100" required {...field("manual")} /></label>
      <button type="submit" disabled={!preview.ready || !!record || pending}>Kézi dobás rögzítése</button>
      <button type="button" disabled={!preview.ready || !!record || pending} onClick={() => submit(rollPercentile())}>Automatikus k100</button>
    </form>}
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

function SpellCard({ row, character, magic, form, km, update }) {
  const { spell, access } = row;
  const [casting, setCasting] = useState(false);
  const preview = castPreview(character, magic, spell, form, {});
  return <div className="mw-detail">
    <div className="mw-spell-hero">
      <img src={artwork(spell)} alt="" width="122" height="96" />
      <div><h3>{spell.name}</h3><span className="mw-tag">{spell.type}</span>
        {spell.note && <p>{spell.note}</p>}
        <p>{row.understood ? "Ismert formula" : "Elsajátításra vár"}</p>
      </div>
    </div>
    <div className="mw-actions"><span>Ep-igény<br /><strong>{costLabel(spell.ep)}</strong></span>
      {(form === "sacred" || access.recorded) ? <button type="button" className="mw-cast-button" aria-expanded={casting}
        onClick={() => setCasting(!casting)}>{casting ? "Panel bezárása" : "✧ Varázslás"}</button>
        : km ? <button type="button" onClick={() => update(previous => grantFormula(character, previous, spell, km))}>Elsajátítás rögzítése (KM)</button>
          : <span>Elsajátítás szükséges</span>}
      <span>Smaragd Tábla<br /><strong>{preview.target == null ? "Paraméterfüggő" : `${Math.min(99, Math.max(1, preview.target))}% sikeresély`}</strong></span>
    </div>
    {casting && <Casting {...{ character, magic, spell, form, km, update }} />}
    {[
      ["Dobás és sikeresély", `Smaragd Tábla · ${preview.level}. szint · célszám: ${preview.target ?? "paraméterfüggő"}`],
      ["Komponensek", spell.components ?? "—"],
      ["Feltételek", [spell.requiredSkill, form === "sacred" ? "Kódexengedély és kikérés" : "Megtanult formula és elegendő Ep",
        spell.fp ? `${spell.fp} Fp` : null].filter(Boolean).join(" · ")],
      ["Hatás", spell.note ?? `Erő: ${spell.power ?? "helyzettől függ"} · A hatás leírása az Alapkönyv ${spell.page}. oldalán.`],
      ["Részletes leírás", `Hatótáv: ${spell.range ?? "—"} · Hatóidő: ${spell.duration ?? "—"} · Elmondás: ${spell.castTime ?? "—"} · Alapkönyv, ${spell.page}. oldal`],
    ].map(([label, value]) => <details key={label}><summary>{label}</summary><p>{value}</p></details>)}
  </div>;
}

export default function MagicWorkshop() {
  const [character] = useState(initialMage);
  const [magic, setMagic] = useState(() => initialSavedMagic(character));
  const currentMagic = useRef(magic);
  const [storageError, setStorageError] = useState(false);
  const [codex, setCodex] = useState(codexOrder[0]);
  const [form, setForm] = useState("academic");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [filters, setFilters] = useState(false);
  const [known, setKnown] = useState(false);
  const [selected, setSelected] = useState(null);
  const [km, setKm] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const all = getRows(character, magic, { form, codex });
  const types = [...new Set(all.map(row => row.spell.type))].sort((a, b) => a.localeCompare(b, "hu"));
  const rows = getRows(character, magic, { query, codex, type, known, form })
    .sort((a, b) => Number(b.understood) - Number(a.understood));
  const missing = codexStatus(codex) === "missing";
  const limits = magicLimits(character);

  function update(action) {
    const previous = currentMagic.current;
    const next = action(previous);
    if (next === previous) return false;
    currentMagic.current = next;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageError(false);
    } catch { setStorageError(true); }
    setMagic(next);
    return true;
  }

  function changeCodex(next) {
    setCodex(next);
    setType("");
    setSelected(null);
  }

  const page = Number(new URLSearchParams(location.search).get("lap")) || 4;
  if ([1, 2, 3].includes(page)) {
    const demo = { ...character, magic };
    return <main className="mw mw-companion">
      <h1>{sheetPages[page - 1]}</h1>
      {page === 1 && <KarakterlapElsoOldal character={demo} stage="Tesztkarakter" onChangeHealth={() => {}} />}
      {page === 2 && <Jartassagok character={demo} />}
      {page === 3 && <Felszereles character={demo} />}
      <SheetNavigation page={page} />
    </main>;
  }

  return <main className="mw">
    <header className="mw-title"><h1>Mágia</h1></header>
    <section className="mw-hero">
      <img src={book} width="160" height="106" alt="" />
      <div><h2>{forms[form]}</h2><p>Választott kódex <strong>{codex}</strong></p><p>{character.name} · Tesztkarakter</p></div>
      <label>Mágiaút<select value={form} onChange={event => { setForm(event.target.value); changeCodex(codex); }}>
        {Object.entries(forms).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select></label>
    </section>
    <CodexStrip codex={codex} onChange={changeCodex} />
    <dl className="mw-resources">
      {[["Aktív Ep", magic.activeEp], ["Esszenciapajzs", magic.shield], ["Felszabadítható Ep", limits.release],
        ["Szabad Ep", availableMagicEp(character, magic)]].map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}
    </dl>
    {storageError && <p role="alert">A böngésző nem tudta menteni a helyi állapotot.</p>}
    <div className="mw-toolbar">
      <input type="search" aria-label="Varázslat keresése" placeholder="Varázslat keresése…" value={query}
        onChange={event => setQuery(event.target.value)} />
      <button type="button" aria-expanded={filters} onClick={() => setFilters(!filters)}>Szűrő{type && " •"}</button>
      <div className="mw-toggle" role="group" aria-label="Ismertség">
        <button type="button" aria-pressed={!known} onClick={() => setKnown(false)}>Mind</button>
        <button type="button" aria-pressed={known} onClick={() => setKnown(true)}>Ismert ★</button>
      </div>
    </div>
    {filters && <label className="mw-type">Varázslattípus<select value={type} onChange={event => setType(event.target.value)}>
      <option value="">Minden típus</option>{types.map(value => <option key={value}>{value}</option>)}
    </select></label>}
    <details className="mw-settings"><summary>Helyi tesztbeállítások</summary>
      <label className="mw-check"><input type="checkbox" checked={km} onChange={event => setKm(event.target.checked)} /> KM-szerep a helyi tesztben</label>
      {km && <label className="mw-type">Akadémikus szakosodás (TESZT)
        <select value={magic.academicSpecialization?.codex ?? ""} onChange={event => {
          const value = event.target.value;
          update(previous => ({ ...previous, academicSpecialization: value ? { codex: value } : null }));
          setSelected(null);
        }}><option value="">Nincs szakosodás</option>
          {codexOrder.slice(2).map(name => <option key={name}>{name}</option>)}
        </select>
      </label>}
      {km && magic.academicSpecialization && <label className="mw-type">Kódexen kívüli formula engedélyezése
        <select value="" onChange={event => {
          const spell = catalog.find(item => item.id === event.target.value);
          if (spell) update(previous => grantFormula(character, previous, spell, km));
        }}><option value="">Válassz formulát</option>
          {catalog.filter(spell => !spellAccess(character, magic, spell, "academic").allowed &&
              canGrantFormula(character, magic, spell))
            .map(spell => <option key={spell.id} value={spell.id}>{spell.name} · {spell.codex}</option>)}
        </select>
      </label>}
    </details>
    {magic.castingLog.length > 0 && <a className="mw-history-link" href="#magiaelozmenyek"
      onClick={() => { document.getElementById("magiaelozmenyek").open = true; }}>Mágiaelőzmények</a>}
    <div className="mw-columns" aria-hidden="true"><span>Varázslat</span><span>Nehézség</span><span>Ep-igény</span><span /></div>
    {missing ? <p>A kódexhez még nincs ellenőrzött adatmodul.</p> : rows.length === 0 && <p>Nincs megjeleníthető varázslat.</p>}
    <ul className="mw-spells" aria-label="Varázslatok">
      {rows.map(row => {
        const { spell } = row;
        const expanded = selected === spell.id;
        return <li key={spell.id} className={expanded ? "mw-expanded" : undefined}>
          <button type="button" className="mw-row" aria-expanded={expanded} onClick={() => setSelected(expanded ? null : spell.id)}>
            <span className="mw-row-name"><img src={artwork(spell)} alt="" loading="lazy" width="42" height="42" />
              <span><strong>{spell.name} {row.understood && <span className="mw-star" aria-label="Ismert">★</span>}</strong>
                <small>{spell.codex} · {row.understood ? "Ismert" : "Elsajátításra vár"}</small></span></span>
            <span>{spell.difficulty ?? "—"}</span><span>{costLabel(spell.ep)}</span><span aria-hidden="true">{expanded ? "⌃" : "⌄"}</span>
          </button>
          {expanded && <SpellCard key={`${spell.id}:${form}`} {...{ row, character, magic, form, km, update }} />}
        </li>;
      })}
    </ul>
    <details className="mw-history" id="magiaelozmenyek">
      <summary>Mágiaelőzmények ({magic.castingLog.length})</summary>
      {[...magic.castingLog].reverse().map(record => <article key={record.id}>
        <h3>{record.spellName}</h3><Outcome record={record} />
        {record.status === "pending" && km && <form className="mw-parameters" onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          setReviewError(update(previous => adjudicateCast(character, previous, record.id, Number(fields.get("loss")),
            String(fields.get("reason")), km)) ? "" : "Ellenőrizd az Ep-keretet és a következményt.");
        }}>
          <label>KM Ep-veszteség<input name="loss" type="number" min="0" required /></label>
          <label>Következmény<input name="reason" maxLength="1000" required /></label>
          <button type="submit">KM elbírálás rögzítése</button>
          {reviewError && <p role="alert">{reviewError}</p>}
        </form>}
      </article>)}
    </details>
    <SheetNavigation page={4} />
  </main>;
}
