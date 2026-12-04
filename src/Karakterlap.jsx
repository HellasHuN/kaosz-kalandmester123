import React from "react";
import Felszereles from "./Felszereles";
import Jartassagok from "./Jartassagok";
import MagicWorkshop from "./magic/MagicWorkshop.jsx";
import Harc from "./harc/Harc.jsx";
import GeneralPage, { CharacterWorkspace, GeneralEditActions } from "./page1/GeneralPage.jsx";

function Karakterlap({
  character, stage, initialEditing = false, initialPage = 1, mode = "player", onSettings, onChat, unread = 0, onSaveSkills, onSaveEquipment, onMagicResources, onMagicCast, onStartCharacterEdit,
  combatClock, combatParty, onCombatScene, onFightChange,
  onFinalizeCharacterEdit, onCancelCharacterEdit, characterEditor, onChangeHealth, confirmTabSwitch, onPageChange, onEditingChange, viewMemory, saveView, codex, onCodex, onLibrary,
}) {
  const [activePage, setActivePage] = React.useState(initialPage);
  const [editing, updateEditing] = React.useState(initialEditing);
  function setEditing(value) { updateEditing(value); onEditingChange(value); }
  const editor = React.useRef(null);
  React.useEffect(() => { if (initialEditing && initialPage === 3 && !viewMemory?.equipmentDraft) editor.current?.start(); }, []);
  if (!character) {
    return (
      <section className="panel">
        <h2>Karakterlap</h2>
        <p>Nincs betöltött karakter.</p>
      </section>
    );
  }

  function openPage(page) {
    if (page !== activePage && confirmTabSwitch()) {
      if (activePage === 1 && editing) onCancelCharacterEdit();
      setEditing(false);
      setActivePage(page);
      onPageChange(page);
    }
  }

  function startEditing() {
    if (activePage === 1) onStartCharacterEdit();
    else if (activePage === 3) editor.current.start();
    setEditing(true);
  }

  function finalizeEditing() {
    const saved = activePage === 1 ? onFinalizeCharacterEdit() : activePage !== 3 || editor.current.save();
    if (saved) setEditing(false);
  }

  function cancelEditing() {
    if (!confirmTabSwitch()) return;
    if (activePage === 1) onCancelCharacterEdit();
    else if (activePage === 3) editor.current.cancel();
    setEditing(false);
  }

  const links = [["details", "Általános", 1], ["skills", "Jártasságok", 2], ["equipment", "Felszerelés", 3], ["magic", "Mágia", 4], ["harc", "Harc", 5]]
    .map(([id, label, page]) => ({ id, label, current: page === activePage, onClick: () => openPage(page) }));
  const actions = activePage !== 5 && <GeneralEditActions editing={editing} onEdit={startEditing} onSave={finalizeEditing} onCancel={cancelEditing} />;
  const header = { onChat, onSettings, unread, onLibrary };

  if (activePage === 1) return <GeneralPage character={character}
    identity={editing ? { ...character, ...characterEditor.identity } : character}
    stage={stage} mode={mode} edit={editing ? characterEditor : null} onChangeHealth={amount => onChangeHealth(amount, editing)}
    header={header} links={links} actions={actions} />;

  const [className, content] = {
    2: ["skills-sheet", <Jartassagok kmMode={mode === "gm"} editing={editing} viewMemory={viewMemory} saveView={saveView} character={character} onSave={onSaveSkills} />],
    3: ["equipment-sheet", <Felszereles kmMode={mode === "gm"} onNavigate={openPage} managedEditing viewMemory={viewMemory} saveView={saveView} ref={editor} character={character} onSave={onSaveEquipment} />],
    5: ["harc-sheet", <Harc character={character} clock={combatClock} others={combatParty} scene={onCombatScene}
      send={onFightChange ? command=>onFightChange(character,command) : undefined} />],
    4: ["magic-sheet", <MagicWorkshop character={character} combatClock={combatClock} onResources={resources => onMagicResources(character, resources)} codex={codex} onCodex={onCodex} km={mode === "gm"} editing={editing}
      onUpdate={onMagicCast ? action => onMagicCast(character.id, action) : undefined} />],
  }[activePage];
  return <CharacterWorkspace mode={mode} character={character}
    className={className} header={header} links={links} actions={actions}>
    {activePage === 4 ? <div className="character-codex">{content}</div> : content}
  </CharacterWorkspace>;
}

export default Karakterlap;
