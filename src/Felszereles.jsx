import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { armorProtection } from "./felszereltVert.js";
import { characterSpeed } from "./gyorsasag.js";
import { withEffectiveStrength } from "./karakterFoeertekek.js";
import { maxHealth } from "./eletero.js";
import { felszereles, felszerelesTipusok } from "./felszerelesAdatok.js";
import { catalog, formatStat, labels, variableStats } from "./felszerelesSzerkesztes.js";
import { equipmentMass, filterRows, inventoryRows, unitMass, validateEntry, zoneNames, zones } from "./equipment/inventory.js";
import weapon from "./equipment/art/weapon.webp";
import armor from "./equipment/art/armor.webp";
import shield from "./equipment/art/shield.webp";
import gear from "./equipment/art/gear.webp";
import dagger from "./equipment/art/dagger.webp";
import torch from "./equipment/art/torch.webp";
import "./equipment/equipment.css";
import "./inventoryTables.css";

const images = { weapon, armor, shield, gear };
const symbols = { all: "✥", weapon: "⚔", armor: "◈", shield: "⛨", gear: "◉" };
const categoryNames = { all: "Összes", ...felszerelesTipusok };
const rulebook = "https://www.fantasycentrum.hu/old/CHERUBION/kaosz_szerepjatek.pdf";
const massText = (value) => value == null ? "—" : `${formatStat(value)} kg`;

const itemArt = { tor: dagger, "gear-faklya": torch };

function Art({ kind, itemId, className = "" }) {
  return <img className={`eq-art ${className}`} src={itemArt[itemId] ?? images[kind] ?? gear} alt="" />;
}

function Heading({ icon, title, children }) {
  return <header className="eq-section-heading"><h2><span aria-hidden="true">{icon}</span> {title}</h2>{children}</header>;
}

export default function Felszereles({ character, onSave, ref, onNavigate, managedEditing = false, kmMode = false, creation = false, viewMemory, saveView }) {
  const [draft, setDraft] = useState(() => viewMemory?.equipmentDraft ?? (creation ? { ...character.equipment, notes: character.equipment?.notes ?? "", items: inventoryRows(character.equipment) } : null));

  const [catalogSearch, setCatalogSearch] = useState("");
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [possession, setPossession] = useState("all");
  const [sort, setSort] = useState("default");
  const [filters, setFilters] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});
  const [panel, setPanel] = useState(null);
  const [form, setForm] = useState(() => viewMemory?.equipmentForm ?? null);
  useEffect(() => {
    if (!viewMemory) return;
    viewMemory.equipmentDraft = draft;
    viewMemory.equipmentForm = form;
    saveView?.();
  }, [draft, form, viewMemory, saveView]);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const originalRows = inventoryRows(character.equipment);
  const rows = draft?.items ?? originalRows;
  const active = rows.filter(row => row.equipped === true);
  const visible = filterRows(rows, search, kind, possession, sort);
  const worn = visible.filter(row => row.equipped === true);
  const carried = visible.filter(row => row.equipped !== true);
  const editing = draft !== null;
  const mass = equipmentMass(rows);
  const defense = armorProtection(draft ?? character.equipment, zoneNames);
  const speed = characterSpeed(withEffectiveStrength({ ...character, equipment: draft ?? character.equipment }));
  const health = maxHealth(character);
  const selected = rows.find(row => row.id === panel?.id);
  const selectedItem = catalog.get(selected?.catalogId ?? panel?.catalogId);
  const formItem = catalog.get(form?.catalogId);
  const addingFromCatalog = panel?.type === "item" && !selected && Boolean(selectedItem);
  const catalogResults = panel?.type === "catalog"
    ? filterRows(felszereles.map(item => ({ catalogId: item.id })), catalogSearch, "all", "all", "name") : [];
  const knownMass = `${mass.incomplete ? "≥ " : ""}${massText(mass.total)}`;
  const covered = zoneNames.filter(zone => defense.protection[zone].covered).length;

  function openPanel(next) {
    const entryForm = next.type === "item" && Boolean(next.catalogId) && editing && !form;
    if (entryForm) {
      setForm({ catalogId: next.catalogId, quantity: 1, values: {}, equipped: false });
      setError("");
    }
    setPanel({ ...next, entryForm });
    if (!dialog.current.open) dialog.current.showModal();
  }

  function toggleTools() {
    if (toolsOpen) { setSearch(""); setKind("all"); setPossession("all"); setFilters(false); }
    setToolsOpen(!toolsOpen);
  }

  function start() {
    setDraft({ ...character.equipment, notes: character.equipment?.notes ?? "", items: originalRows });
    setError("");
  }

  function cancel() {
    setDraft(null);
    setForm(null);
    setError("");
  }

  function save() {
    if (!editing || form) return false;
    if (onSave(character, draft, { kmMode }) === false) return false;
    if (!creation) cancel();
    return true;
  }
  useImperativeHandle(ref, () => ({ start, save, cancel }));

  function replaceItems(items) {
    const next = { ...draft, items };
    if (creation && onSave(character, next, { kmMode }) === false) return;
    setDraft(next);
  }

  function openCatalog() {
    setCatalogSearch("");
    setError("");
    openPanel({ type: "catalog" });
  }

  function editRow(row) {
    setForm({ ...row });
    setError("");
    setToolsOpen(true);
    if (dialog.current?.open) dialog.current.close();
  }

  function submitEntry(event) {
    event.preventDefault();
    if (!editing || !form?.catalogId || (!catalog.has(form.catalogId) && !form.id)) {
      setError(editing ? "Válassz felszerelést a katalógusból." : "A módosításhoz kapcsold be a Szerkesztést.");
      return;
    }
    const previous = originalRows.find(row => row.id === form.id);
    const problem = validateEntry(form, { kmMode, previous: character.gmOverrides ? previous : undefined });
    setError(problem);
    if (problem) return;
    const row = { ...form, quantity: Number(form.quantity), id: form.id ?? crypto.randomUUID() };
    replaceItems(form.id == null ? [...rows, row] : rows.map(item => item.id === form.id ? row : item));
    setForm(null);
    if (panel?.entryForm) dialog.current.close();
  }

  function renderEntryForm(inCatalog = false) {
    return <form className="eq-form" noValidate onSubmit={submitEntry}>
      {!inCatalog && <label>Tárgy <select required disabled={form.id != null} value={form.catalogId}
        onChange={event => setForm({ ...form, catalogId: event.target.value, values: {} })}>
        <option value="">Válassz a katalógusból</option>
        {form.catalogId && !formItem && <option value={form.catalogId}>{form.catalogId}</option>}
        {Object.entries(felszerelesTipusok).map(([key, label]) => <optgroup key={key} label={label}>
          {felszereles.filter(item => item.kind === key).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </optgroup>)}
      </select></label>}
      <label>Mennyiség <span className="eq-stepper">
        <button type="button" aria-label="Mennyiség csökkentése" disabled={Number(form.quantity) <= 1} onClick={() => setForm({ ...form, quantity: Number(form.quantity) - 1 })}>−</button>
        <input type="number" aria-label="Mennyiség" min="1" step="1" required value={form.quantity} onChange={event => setForm({ ...form, quantity: event.target.value })} />
        <button type="button" aria-label="Mennyiség növelése" onClick={() => setForm({ ...form, quantity: Number(form.quantity) + 1 })}>+</button>
      </span></label>
      {variableStats(formItem).map(([key, [min, max]]) => <label key={key}>{labels[key] ?? key} <small>({formatStat(min)}–{formatStat(max)})</small>
        <input type="number" inputMode="decimal" step="any" value={form.values?.[key] ?? ""} onChange={event => setForm({
          ...form, values: { ...form.values, [key]: event.target.value === "" ? null : Number(event.target.value) },
        })} /></label>)}
      <label className="eq-wide">Megjegyzés <input value={form.note ?? ""} onChange={event => setForm({ ...form, note: event.target.value })} /></label>
      {error && <p className="eq-wide" role="alert">{error}</p>}
      <div className="eq-wide eq-actions"><button type="submit" className="eq-red">{form.id == null ? "+ Hozzáadás" : "Alkalmazás"}</button>
        <button type="button" onClick={() => { setForm(null); setError(""); if (inCatalog) openCatalog(); }}>Mégse</button></div>
    </form>;
  }

  function rowList(entries, empty, label = "Felszereléstételek") {
    return entries.length ? <div className="parchment-scroll equipment-table" role="region" aria-label={label} tabIndex={0}>
      <div className="equipment-columns parchment-heading" aria-hidden="true">
        <span>Tárgy</span><span><span className="table-wide-label">Mennyiség</span><span className="table-narrow-label">Db</span></span><span>Tömeg</span><span>Tulajdonságok</span><span>Állapot</span><span>Megjegyzés</span>
      </div><ul className="eq-list">{entries.map(row => {
      const item = catalog.get(row.catalogId);
      const weight = unitMass(row);
      const properties = Object.entries(item?.stats ?? {}).filter(([key]) => key !== "massKg");
      const [first] = properties;
      return <li key={row.id}>
        <button type="button" className="eq-row-title" aria-expanded={Boolean(expandedRows[row.id])} onClick={event => {
          const details = event.currentTarget.closest("li")?.querySelector("details");
          if (details) details.open = !details.open;
        }}>
          <Art kind={item?.kind} itemId={item?.id} />
          <span>{item?.name ?? row.catalogId}</span>
        </button>
        <span className="eq-quantity">× {row.quantity}</span>
        <span className="eq-row-weight">{massText(weight)}{weight != null && Number(row.quantity) > 1 && <small>{massText(weight * Number(row.quantity))} összesen</small>}</span>
        <span className="eq-row-property">{first ? `${labels[first[0]] ?? first[0]}: ${[].concat(row.values?.[first[0]] ?? first[1]).map(formatStat).join("–")}` : "—"}</span>
        <span className="eq-row-status">{row.equipped ? "Viselt" : "Hordozott"}</span>
        <span className="table-note" data-empty={!row.note}>{row.note || "—"}</span>
        <details className="eq-row-details" onToggle={event => { const open = event.currentTarget.open; setExpandedRows(previous => previous[row.id] === open ? previous : { ...previous, [row.id]: open }); }}>
          <summary>Részletek</summary>
          <button type="button" onClick={() => openPanel({ type: "item", id: row.id })}>Adatlap és műveletek</button>
          {editing && <div className="eq-row-actions">
          <button type="button" aria-label={`Szerkesztés: ${item?.name ?? row.catalogId}`} onClick={() => editRow(row)}>✎</button>
          <button type="button" aria-label={`Eltávolítás: ${item?.name ?? row.catalogId}`} onClick={() => openPanel({ type: "remove", id: row.id })}>⌫</button>
        </div>}
          {item?.description && <p>{item.description}</p>}
          <dl><div><dt>Ár</dt><dd>{item?.price ?? "—"}</dd></div>
            {row.note && <div><dt>Megjegyzés</dt><dd>{row.note}</dd></div>}
            {Object.entries(item?.stats ?? {}).map(([key, value]) => <div key={key}>
              <dt>{labels[key] ?? key}</dt>
              <dd>{Array.isArray(value) && row.values?.[key] == null ? value.map(formatStat).join(" – ") : formatStat(row.values?.[key] ?? value)}</dd>
            </div>)}
          </dl>
        </details>
      </li>;
    })}</ul></div> : <p className="eq-empty">{empty}</p>;
  }

  function armorSummary(zone) {
    const info = defense.protection[zone];
    return info.covered ? [...info.levels, ...(info.unknown ? ["?"] : [])].join(" / ") : "—";
  }

  return <section className="eq-shell eq-compact" aria-label="Felszerelés kezelése" data-unsaved={editing && (!!form || JSON.stringify(draft.items) !== JSON.stringify(originalRows) || draft.notes !== (character.equipment?.notes ?? ""))}>
    <header className="eq-masthead">
      <button type="button" onClick={toggleTools} aria-expanded={toolsOpen} aria-label="Felszereléskatalógus">◫</button>
      <h1>Felszerelés</h1>
      <button type="button" onClick={() => openPanel({ type: "help" })} aria-label="Súgó">?</button>
    </header>
    {toolsOpen && <>
    <div className="eq-metrics">
      <button type="button" onClick={() => openPanel({ type: "weight" })}><strong>◉</strong><span>Terhelés<b>{knownMass}</b></span></button>
      <button type="button" onClick={() => openPanel({ type: "armor", zone: "Mellkas" })}><strong>⛨</strong><span>Védelem<b>{covered}/{zones.length} zóna</b></span></button>
      <button type="button" onClick={() => openPanel({ type: "weight" })}><strong>♟</strong><span>Gyorsaság<b>{speed.value ?? "—"}</b></span></button>
      <div><strong>♥</strong><span>Életerő<b>{character.currentFp ?? health} / {health} Fp</b></span></div>
    </div>
    <nav className="eq-categories" aria-label="Felszerelési kategóriák">
      {Object.entries(categoryNames).map(([key, name]) => <button type="button" key={key}
        aria-pressed={kind === key} onClick={() => setKind(key)}><span>{symbols[key]}</span> {name}</button>)}
    </nav>
    <div className="eq-controls">
      <div className="eq-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Felszerelés keresése" placeholder="Felszerelés keresése…" value={search} onChange={event => setSearch(event.target.value)} />
        <button type="button" disabled={!search} onClick={() => setSearch("")} aria-label="Keresés törlése">×</button></div>
      <button type="button" aria-expanded={filters} onClick={() => setFilters(!filters)}>⚱ Szűrő</button>
      <div className="eq-possession" role="group" aria-label="Birtoklás">
        {[["all", "Mind"], ["owned", "Hordozott"], ["worn", "Viselt"]].map(([value, label]) =>
          <button type="button" key={value} aria-pressed={possession === value} onClick={() => setPossession(value)}>{label}</button>)}
      </div>
    </div>
    {filters && <div className="eq-filter"><label>Rendezés <select value={sort} onChange={event => setSort(event.target.value)}>
      <option value="default">Mentési sorrend</option><option value="name">Név szerint</option>
      <option value="mass">Tömeg szerint</option><option value="quantity">Mennyiség szerint</option>
    </select></label></div>}
    <div className="eq-actions eq-tools-actions"><button type="button" onClick={openCatalog}>Felszereléskódex megnyitása</button>
      {editing && !form && <button type="button" className="eq-red" onClick={() => setForm({ catalogId: "", quantity: 1, values: {}, equipped: false })}>+ Új tárgy</button>}
      {!editing && !managedEditing && <button type="button" onClick={start}>✎ Szerkesztés indítása</button>}
    </div>
    </>}
    <div className="eq-actions">
      <button type="button" className="eq-red" disabled={!editing}
        aria-describedby={!editing ? "equipment-edit-required" : undefined} onClick={openCatalog}>+ Új felszerelés</button>
    </div>
    {!editing && <p className="eq-empty" id="equipment-edit-required">Új felszerelés felvételéhez kapcsold be a Szerkesztést.</p>}
    {editing && (toolsOpen || form) && <section className="eq-block" id="eq-editor">
      <Heading icon="✦" title="Felszerelés hozzáadása / szerkesztése"><span>{editing ? (kmMode ? "KM-szerkesztés" : "Szerkesztés") : "Megtekintés"}</span></Heading>
      <div className="eq-edit">
        <Art kind={formItem?.kind ?? "weapon"} itemId={formItem?.id} className="eq-edit-art" />
        {!editing ? <div className="eq-edit-start"><p>A készlet megtekinthető. A módosításokat mentés előtt ellenőrizheted.</p>
          {!managedEditing && <button type="button" className="eq-red" onClick={start}>✎ Szerkesztés indítása</button>}</div> : <>
          {form ? !panel?.entryForm && renderEntryForm() : <div className="eq-edit-start">
            <label>Készlet megjegyzése <input value={draft.notes} onChange={event => setDraft({ ...draft, notes: event.target.value })} /></label>
          </div>}
        </>}
      </div>
    </section>}
    <section className="eq-block">
      <Heading icon="♜" title="Jelenleg viselt felszerelés"><button type="button" onClick={() => openPanel({ type: "armor", zone: "Mellkas" })}>⛨ Testzónák</button></Heading>
      {rowList(worn, "Nincs megjeleníthető viselt felszerelés.", "Viselt tárgyak listája")}
    </section>
    <section className="eq-block">
      <Heading icon="▣" title="Hordozott felszerelés"><span>{carried.length} tétel · Össztömeg: {knownMass}</span></Heading>
      {rowList(carried, "Nincs megjeleníthető hordozott tárgy.", "Hordozott tárgyak listája")}
      {!editing && character.equipment?.notes && <p className="eq-empty">{character.equipment.notes}</p>}
    </section>
    {editing && !managedEditing && <div className="eq-save eq-actions">
      <button type="button" className="eq-red" disabled={!!form} onClick={save}>{creation ? "Alkalmazás a készülő karakterre" : "Készlet mentése"}</button>
      {!creation && <button type="button" onClick={() => { if (window.confirm("Elveted a felszerelés módosításait?")) cancel(); }}>Szerkesztés elvetése</button>}
    </div>}
    {onNavigate && <nav className="eq-footer" aria-label="Karakterlap oldalai">
      {[["♙", "Általános", 1], ["⚔", "Jártasságok", 2], ["◫", "Mágia", 4], ["▣", "Felszerelés", 3], ["⚙", "Egyéb", null]].map(([icon, title, page]) =>
        <button type="button" key={title} aria-current={page === 3 ? "page" : undefined}
          onClick={() => page == null ? openPanel({ type: "help" }) : onNavigate(page)}><b aria-hidden="true">{icon}</b>{title}</button>)}
    </nav>}
    <dialog ref={dialog} className="eq-dialog" onClose={() => { if (panel?.entryForm) setForm(null); setPanel(null); }} aria-label="Felszerelés panel">
      <header className="eq-dialog-header"><h2>{panel?.type === "item" ? selectedItem?.name ?? selected?.catalogId :
        ({ catalog: "Felszereléskódex", help: "Felszerelés súgó", armor: "Páncélzat és testzónák", weight: "Terhelés és gyorsaság", remove: "Tárgy eltávolítása" })[panel?.type]}</h2>
        <form method="dialog"><button aria-label="Panel bezárása">×</button></form></header>
      {panel?.type === "catalog" && <div className="eq-catalog-pane">
        <label>Keresés a felszereléskatalógusban
          <input type="search" value={catalogSearch} onChange={event => setCatalogSearch(event.target.value)} />
        </label>
        {!catalogResults.length && <p className="eq-empty" role="status">Nincs találat.</p>}
        <ul className="eq-catalog">
        {catalogResults.map(({ catalogId }) => catalog.get(catalogId)).map(item => <li key={item.id}><button type="button" onClick={() => openPanel({ type: "item", catalogId: item.id })}>
          <Art kind={item.kind} itemId={item.id} /><span>{item.name}<small>{categoryNames[item.kind]}</small></span></button></li>)}
      </ul></div>}
      {panel?.type === "item" && <div className="eq-detail">
        <Art kind={selectedItem?.kind} itemId={selectedItem?.id} />
        <dl>
          <dt>Kategória</dt><dd>{categoryNames[selectedItem?.kind] ?? "Régi bejegyzés"}</dd>
          <dt>Ár</dt><dd>{selectedItem?.price ?? "—"}</dd>
          {selectedItem?.description && <><dt>Leírás</dt><dd>{selectedItem.description}</dd></>}
          {selected && <><dt>Mennyiség</dt><dd>{selected.quantity}</dd><dt>Egyedi tömeg</dt><dd>{massText(unitMass(selected))}</dd>
            <dt>Viselés</dt><dd>{selected.equipped === true ? "Viselt" : selected.equipped === false ? "Tartalék" : "Nincs rögzítve"}</dd>
            {selected.note && <><dt>Megjegyzés</dt><dd>{selected.note}</dd></>}</>}
          {Object.entries(selectedItem?.stats ?? {}).map(([key, value]) => <div key={key}>
            <dt>{labels[key] ?? key}</dt><dd>{Array.isArray(value)
              ? `${value.map(formatStat).join("–")}${selected?.values?.[key] != null ? ` · Rögzítve: ${formatStat(selected.values[key])}` : ""}`
              : formatStat(value)}</dd></div>)}
        </dl>
        {addingFromCatalog && (panel.entryForm && form ? renderEntryForm(true)
          : <p className="eq-empty">{editing ? "Előbb fejezd be vagy vond vissza a megkezdett tárgyszerkesztést."
            : "Új felszerelés felvételéhez kapcsold be a Szerkesztést."}</p>)}
        {editing && selected && <div className="eq-actions">
          <button type="button" className="eq-red" onClick={() => editRow(selected)}>Szerkesztés</button>
          {!creation && selectedItem?.kind === "armor" && <button type="button" onClick={() => onNavigate?.(5)}>Viselt páncélzat a Harc fülön</button>}
          {(["weapon", "shield"].includes(selectedItem?.kind) || (creation && selectedItem?.kind === "armor")) && <button type="button" onClick={() => {
            replaceItems(rows.map(row => row.id === selected.id ? { ...row, equipped: row.equipped !== true } : row));
          }}>{selected.equipped === true ? "Levétel" : "Használatba vétel"}</button>}
        </div>}
      </div>}
      {panel?.type === "armor" && <div className="eq-armor-panel">
        <div className="eq-zone-buttons">{zoneNames.map(zone => <button type="button" key={zone} aria-pressed={panel.zone === zone}
          onClick={() => setPanel({ ...panel, zone })}>{zone} · {armorSummary(zone)}</button>)}</div>
        <h3>{panel.zone} · {armorSummary(panel.zone)}</h3>
        {rowList(active.filter(row => armorProtection({ items: [row] }, zoneNames).protection[panel.zone]?.covered), "Nincs rögzített vért ezen a zónán.")}
        {(defense.unknownEquipment || defense.unknownCoverage || defense.unknownLevel) &&
          <p>A védelem részben bizonytalan. A viselés, a lefedettség vagy a vértszint pontosítandó.</p>}
      </div>}
      {panel?.type === "weight" && <div className="eq-text-panel">
        <p>Ismert felszereléstömeg <strong>{massText(mass.total)}</strong></p>
        <p>Szabály szerinti gyorsaság <strong>{speed.value ?? "—"}</strong></p>
        {mass.incomplete && <p>A teljes tömeghez egyes tárgyak súlyadata hiányzik.</p>}
        {speed.reason && <p>{speed.reason}</p>}
      </div>}
      {panel?.type === "help" && <div className="eq-text-panel">
        <p>Válassz tárgyat az adatlap megnyitásához. A készlet szerkesztésekor a változások a mentés gombbal rögzíthetők.</p>
        <p>A hiányzó katalógusadatokat és a nyitott szabályértelmezéseket további egyeztetésre jelöljük.</p>
        <a href={rulebook} target="_blank" rel="noreferrer">Hivatalos KÁOSZ alapkönyv</a>
      </div>}
      {panel?.type === "remove" && <div className="eq-text-panel"><p>Eltávolítod a készletből ezt a tételt? <strong>{selectedItem?.name ?? selected?.catalogId}</strong></p>
        <div className="eq-actions"><button type="button" className="eq-red" onClick={() => {
          if (editing && selected) replaceItems(rows.filter(row => row.id !== selected.id));
          if (form?.id === selected?.id) setForm(null);
          dialog.current.close();
        }}>Eltávolítás megerősítése</button><button type="button" onClick={() => dialog.current.close()}>Mégse</button></div></div>}
    </dialog>
  </section>;
}
