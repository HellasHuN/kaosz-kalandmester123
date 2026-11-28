import React from "react";
import Felszereles from "./Felszereles";
import Jartassagok from "./Jartassagok";
import Magia from "./Magia";
import KarakterlapElsoOldal from "./KarakterlapElsoOldal";

function Karakterlap({
  character, onSaveSkills, onSaveEquipment, onSaveMagic, onSaveProfile,
  onChangeHealth, onLibrary, onHome, saveBlocked, confirmLeaving,
}) {
  const [activePage, setActivePage] = React.useState(1);
  const [editing, setEditing] = React.useState(false);
  const editor = React.useRef(null);
  if (!character) {
    return (
      <section className="panel">
        <h2>Karakterlap</h2>
        <p>Nincs betöltött karakter.</p>
      </section>
    );
  }

  function openPage(page) {
    if (page !== activePage && confirmLeaving()) {
      setEditing(false);
      setActivePage(page);
    }
  }

  function startEditing() {
    editor.current.start();
    setEditing(true);
  }

  function finalizeEditing() {
    const saved = editor.current.save();
    if (saved) setEditing(false);
  }

  function cancelEditing() {
    if (!confirmLeaving()) return;
    editor.current.cancel();
    setEditing(false);
  }

  if (activePage === 1) {
    return <KarakterlapElsoOldal character={character} onChangeHealth={onChangeHealth}
      onOpenPage={openPage} onSaveProfile={onSaveProfile} onLibrary={onLibrary} onHome={onHome} saveBlocked={saveBlocked} />;
  }

  return (
    <div className={activePage === 2 ? "skills-reference-page" : undefined}>
    {activePage === 2 && <header className="skills-reference-banner"><h1>KÁOSZ KALANDMESTER</h1></header>}
    <div className="character-sheet-toolbar">
    <nav className="karakterlap-nav" aria-label="Karakterlap oldalai">
  {[activePage === 2 ? "Karakterlap I." : "Karakter", activePage <= 2 ? "Jártasságok" : "Képzettségek", "Felszerelés", "Mágia"].map((label, index) => (
    <button key={index} type="button" aria-label={label} aria-current={activePage === index + 1 ? "page" : undefined}
      onClick={() => openPage(index + 1)}>
      {label}
    </button>
  ))}
</nav>
    <div className="character-sheet-actions">
      <button type="button" disabled={editing} onClick={startEditing}>Szerkesztés</button>
      <button type="button" disabled={!editing} onClick={finalizeEditing}>Véglegesítés</button>
      {editing && <button type="button" onClick={cancelEditing}>Mégse</button>}
    </div>
    </div>
    {activePage === 2 && <Jartassagok ref={editor} character={character} onSave={onSaveSkills} />}
    {activePage === 3 && (
      <Felszereles ref={editor} character={character} onSave={onSaveEquipment} />
    )}
    {activePage === 4 && (
      <Magia ref={editor} character={character} onSave={onSaveMagic} />
    )}
    </div>
  );
}

export default Karakterlap;
