import { Compass, MessageCircle, Swords } from "lucide-react";
import KmDesk from "../km/KmDesk.jsx";
import { playerSegments, readDesk } from "../km/desk.js";
import SegmentTimeline from "./SegmentTimeline.jsx";
import { useState } from "react";
import { ApplicationHeading } from "./ApplicationChrome.jsx";
import { IllustratedHeader } from "../page1/GeneralPage.jsx";
import { addMessage, conversationFor, markConversationRead, unreadMessages } from "./localAdventure.js";

export default function TestMode({ mode, viewMemory, initialTab = "overview", initialCharacterId, characters, adventure, onChange, onSelectMode, onOpenCharacter, onTabChange, onRecipientChange, onReturnHome, saveView }) {
  const [tab, setTab] = useState(initialTab);
  function openTab(next) {
    setTab(next);
    onTabChange(next);
  }
  const [recipient, setRecipient] = useState(() => String(initialCharacterId ?? ""));
  const [text, setText] = useState("");
  if (!mode) return (
    <section className="test-panel campaign-surface">
      <ApplicationHeading>Kaland kezdete</ApplicationHeading>
      <div className="test-actions">
        <button type="button" onClick={() => onSelectMode("player")}>Játékos mód</button>
        <button type="button" onClick={() => onSelectMode("km")}>Kalandmester mód</button>
      </div>
    </section>
  );

  if (mode === "km") return <KmDesk {...{viewMemory, initialTab, initialCharacterId, characters, adventure, onChange,
    onOpenCharacter, onTabChange, onRecipientChange, onReturnHome, saveView}} />;
  const selected = characters.find(({ id }) => String(id) === recipient) ?? characters[0];
  const messages = conversationFor(adventure, selected?.id);
  const unread = unreadMessages(adventure, selected?.id, mode);

  function readThread(id) {
    const next = markConversationRead(adventure, id, mode);
    if (next !== adventure) onChange(next);
  }

  function send(event) {
    event.preventDefault();
    const next = addMessage(adventure, selected?.id, mode, text, new Date().toISOString());
    if (next !== adventure) {
      onChange(next);
      setText("");
    }
  }

  return <section className="test-panel adventure-desk campaign-surface">
    {tab === "messages" && selected ? <IllustratedHeader character={selected} title="Üzenetek"
      subtitle="Játékos mód" showTools={false} />
      : <ApplicationHeading>Játékos mód</ApplicationHeading>}
    <div className="adventure-desk-layout">
    <nav className="test-actions adventure-desk-navigation" aria-label="Tesztkaland">
      <button type="button" aria-pressed={tab === "overview"} onClick={() => openTab("overview")}><Compass aria-hidden="true" size={16} />Kaland áttekintése</button>
      <button type="button" aria-pressed={tab === "messages"} onClick={() => {
        openTab("messages");
        readThread(selected?.id);
      }}><MessageCircle aria-hidden="true" size={16} />Üzenetek{unread > 0 && <span aria-label={`${unread} olvasatlan üzenet`}> ({unread})</span>}</button>
      <button type="button" aria-pressed={tab === "segments"} onClick={() => openTab("segments")}><Swords aria-hidden="true" size={16} />Harci szegmensek</button>
    </nav>
    <div className="adventure-desk-content">
    {tab === "overview" && <>
      <h3>Kaland áttekintése</h3>
      <p>{adventure.desk ? "A jelenet részleteit a KM osztja meg." : "Egy kihűlt fogadó ablakában lámpa ég. A csapat nyomokat kereshet, vagy bekopoghat."}</p>
    </>}
    {(tab === "overview" || tab === "messages") && <>
      <label>Karakter <select value={selected ? String(selected.id) : ""} onChange={event => {
        setRecipient(event.target.value);
        onRecipientChange(event.target.value);
        if (tab === "messages") readThread(event.target.value);
      }}>
        {characters.map(character => <option key={character.id} value={String(character.id)}>{character.name}</option>)}
      </select></label>
      {tab === "overview" && selected && <button type="button" onClick={() => onOpenCharacter(selected)}>Karakterlap megnyitása</button>}
    </>}
    {tab === "segments" && <SegmentTimeline characters={characters}
      entries={playerSegments(adventure.segments ?? [], readDesk(adventure))} current={adventure.currentSegment} />}
    {tab === "messages" && <>
      <p>Helyi szimuláció ebben a böngészőben. Az üzenetekhez nincs szerveroldali hozzáférés-védelem.</p>
      {messages.length ? <ul className="test-messages">{messages.map((message, index) => <li key={index}>
        <strong>{message.author === "km" ? "KM" : selected?.name}</strong>{" "}
        <time dateTime={message.sentAt}>{new Date(message.sentAt).toLocaleString("hu-HU")}</time>
        <p>{message.text}</p>
      </li>)}</ul> : <p>Nincsenek üzenetek.</p>}
      <form onSubmit={send}>
        <label>Üzenet <textarea value={text} onChange={event => setText(event.target.value)} required maxLength={2000} /></label>
        <button type="submit" disabled={!selected || !text.trim()}>Küldés</button>
      </form>
    </>}
    </div>
    </div>
  </section>;
}
