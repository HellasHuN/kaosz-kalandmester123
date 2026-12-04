import KarakterlapElsoOldal from "../KarakterlapElsoOldal.jsx";
import { Bell, BookOpen, Backpack, MessageCircle, Settings, Shield, Swords, UserRound, Hourglass, House, Pencil } from "lucide-react";
import { characterAdjustments, characterStats } from "../karakterFoeertekek.js";
import { readMagic } from "../magiaSzabalyok.js";
import { profileFields, readProfile } from "../characterProfile.js";
import { pageAncestryTheme, portraitUrl } from "../teszt/ancestryTheme.js";
import "./general-page.css";

const missing = "—";
const navigationIcons = { details: UserRound, skills: Swords, magic: BookOpen, equipment: Backpack, harc: Swords, chat: MessageCircle, home: House, settings: Settings };

export function IllustratedHeader({ character, creation, actions, onChat, onSettings, onLibrary, unread, subtitle = "Általános", title = creation ? "Karakteralkotás" : "Karakterlap", showTools = true }) {
  const { race, subrace, gender, age, name } = character;
  const illustratedHuman = race === "Ember" && !subrace && gender === "Férfi";
  return <header className="general-hero" data-illustrated-human={illustratedHuman}
    style={pageAncestryTheme(race, subrace, gender)}>
    {!illustratedHuman && <div className="general-hero-portrait" role="img" aria-label={[race, subrace, gender, "portré"].filter(Boolean).join(" · ")} />}
    {character.ancestry?.parents?.some(parent => parent?.race) && <div className="general-parent-portraits" aria-label="Szülői származás">
      {character.ancestry.parents.map((parent, index) => parent?.race && <img key={index}
        src={portraitUrl(parent.race, parent.subrace, parent.gender)} alt={parent.race} title={parent.race} />)}
    </div>}
    <div className="general-ribbon">
      <h2>{title}</h2>
      <span>{subtitle}</span>
    </div>
    <div className="general-identity">
      <h1>{name || "Új karakter"}</h1>
      <div className="general-identity-tags">
        {race && <span><Shield />{[race, subrace].filter(Boolean).join(" · ")}</span>}
        {gender && <span><UserRound />{gender}</span>}
        {age && <span><Hourglass />{age} év</span>}
      </div>
    </div>
    {creation ? actions && <div className="general-new">{actions}</div> : showTools && <>
      <div className="general-hero-tools">
        <button type="button" aria-label={unread ? `Értesítések · ${unread} olvasatlan üzenet` : "Értesítések"} onClick={onChat}>
          <Bell />{unread > 0 && <sup aria-hidden="true">{unread}</sup>}
        </button>
      </div>
      {onLibrary && <button className="general-library" type="button" onClick={onLibrary}>Mentett karakterek</button>}
      <button className="general-settings" type="button" aria-label="Beállítások" onClick={onSettings}><Settings /></button>
    </>}
  </header>;
}

function DataList({ fields, className }) {
  return <dl className={className}>{fields.map(([label, value]) =>
    <div key={label}><dt>{label}</dt><dd>{value || missing}</dd></div>)}</dl>;
}

function CharacterInformation({ character, stage, magic, edit }) {
  const profile = edit?.profile ?? readProfile(character);
  const parents = character.ancestry?.parents?.map(parent => parent?.race).filter(Boolean) ?? [];
  const origin = (parents.length ? parents : [character.parent1, character.parent2].filter(Boolean)).join(" / ");
  const basics = [
    ["Név", edit?.name ?? character.name], ["Faj", edit?.race ?? character.race],
    ["Életkor", edit?.age ?? (character.age && `${character.age} év`)], ["Nem", edit?.gender ?? character.gender],
  ];
  const background = [
    ["Származási hely", profile.birthplace], ["Vallás", edit?.religion ?? (character.religion || magic.patron)],
    ["Vérvonal", origin], ["Életszakasz", edit?.stage ?? stage],
    ...(character.jp != null ? [["Elkölthető Jp", String(character.jp)]] : []),
  ];
  const profileValue = ([key, label, unit]) => [label, edit
    ? <input aria-label={label} type={unit ? "number" : "text"} min={unit ? "0.01" : undefined} step={unit ? "any" : undefined}
        maxLength={160} value={profile[key]} onChange={event => edit.setProfile(key, event.target.value)} />
    : profile[key] && `${profile[key]}${unit ? ` ${unit}` : ""}`];
  if (edit) background.shift();
  return <section className="general-info general-frame" aria-label="Karakter adatai">
    <h3><UserRound />Karakter adatai</h3>
    <DataList className="general-basics" fields={basics} />
    {edit?.subrace}
    <details open={Boolean(edit)}>
      <summary>További adatok</summary>
      <div className="general-info-columns">
        <DataList className="general-data" fields={background} />
        <DataList className="general-data" fields={profileFields.filter(([key]) => edit || key !== "birthplace").map(profileValue)} />
      </div>
      {edit?.ancestry}
      {edit?.ageOptions}
      <div className="general-notes">
        <span>Megjegyzések</span>
        {edit?.setNotes ? <textarea aria-label="Megjegyzések" value={edit.notes} onChange={event => edit.setNotes(event.target.value)} /> : <p>{character.equipment?.notes || missing}</p>}
      </div>
    </details>
  </section>;
}

function GeneralNavigation({ links, creation = false, label = creation ? "A karakteralkotás részei" : "Karakterlap oldalai" }) {
  return <nav className="general-navigation" aria-label={label}>
    {links.map(({ id, label: linkLabel, current, onClick }) => {
      const Icon = navigationIcons[id];
      return <button key={id} data-sheet-tab={id} type="button" aria-current={!creation && current ? "page" : undefined}
        aria-pressed={creation ? current : undefined} onClick={onClick}><Icon /><span>{linkLabel}</span></button>;
    })}
  </nav>;
}

export function CharacterWorkspace({ mode, className = "", header, actions, links, children, character }) {
  const creation = mode === "creation";
  return <article className={`general-sheet ${className}`} data-mode={mode} data-ancestry-background={Boolean(character?.race)} style={character?.race ? pageAncestryTheme(character.race, character.subrace, character.gender) : undefined}>
    {creation && header?.actions && <div className="compact-creation-actions">{header.actions}</div>}
    {!creation && header && <div className="compact-sheet-tools" role="group" aria-label="Karakterlap eszközei">
      {header.onLibrary && <button type="button" onClick={header.onLibrary} aria-label="Mentett karakterek"><BookOpen /></button>}
      {header.onChat && <button type="button" onClick={header.onChat}
        aria-label={header.unread ? `Értesítések · ${header.unread} olvasatlan üzenet` : "Értesítések"}><Bell /></button>}
      {header.onSettings && <button type="button" onClick={header.onSettings} aria-label="Beállítások"><Settings /></button>}
    </div>}
    {children}
    {actions}
    {links && <GeneralNavigation links={links} creation={creation} />}
  </article>;
}

export function GeneralEditActions({ editing, onEdit, onSave, onCancel }) {
  return <div className="general-edit">
    <button type="button" disabled={editing} onClick={onEdit}><Pencil />Szerkesztés</button>
    {editing && <><button type="button" onClick={onSave}>Véglegesítés</button><button type="button" onClick={onCancel}>Mégse</button></>}
  </div>;
}

export default function GeneralPage({ character, identity = character, stage, edit, mode = "player", onChangeHealth,
  extra, budget, actions, header, links }) {
  const creation = mode === "creation";
  const displayed = { ...character, stats: edit?.stats ?? characterStats(character), adjustments: edit?.adjustments ?? characterAdjustments(character), componentOverrides: edit?.componentOverrides ?? character.componentOverrides };
  const magic = readMagic(character);
  return <KarakterlapElsoOldal character={displayed} identity={identity} mode={mode} edit={edit}
    onChangeHealth={onChangeHealth} onLibrary={header?.onLibrary} onHome={header?.onSettings}
    onChat={header?.onChat} links={links && <GeneralNavigation links={links} creation={creation} />}
    actions={actions} budget={budget} extra={extra} editor={<>
      <CharacterInformation character={character} stage={stage} magic={magic} edit={edit} />
      {edit?.renderTraits && <details className="general-frame"><summary>Előnyök és hátrányok szerkesztése</summary>{edit.renderTraits(creation)}</details>}
    </>} />;
}
