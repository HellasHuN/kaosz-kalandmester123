import { useState } from "react";
import { createRoot } from "react-dom/client";
import { readCharacters, writeCharacters } from "../karakterMentes.js";
import AlabastromCodex from "./AlabastromCodex.jsx";

function StandaloneCodex() {
  const [saved, setSaved] = useState(() => readCharacters(() => window.localStorage));
  const [selected, setSelected] = useState(() => String(saved.characters[0]?.id ?? ""));
  const [message, setMessage] = useState("");
  const [kmMode, setKmMode] = useState(false);
  const character = saved.characters.find(item => String(item.id) === selected);

  function reload() {
    setSaved(readCharacters(() => window.localStorage));
    setMessage("");
  }

  function updateCharacter(transform) {
    const current = readCharacters(() => window.localStorage);
    if (current.blocked || current.raw !== saved.raw) {
      setMessage("A karaktermentés közben megváltozott. Töltsd újra az adatokat.");
      return;
    }
    const characters = current.characters.map(item => String(item.id) === selected ? transform(item) : item);
    if (characters.every((item, index) => item === current.characters[index])) {
      setMessage("A műveletet nem lehetett rögzíteni. Ellenőrizd a feltételeket és az Ep-keretet.");
      return;
    }
    if (!writeCharacters(() => window.localStorage, characters, current.raw)) {
      setMessage("A mentés sikertelen. Töltsd újra az adatokat.");
      return;
    }
    reload();
  }

  return <main>
    <div className="air-character">
      <label>Karakter <select value={character ? selected : ""} onChange={event => setSelected(event.target.value)}>
        <option value="" disabled>Válassz karaktert</option>
        {saved.characters.map(item => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
      </select></label>
      <button type="button" onClick={reload}>Mentés visszatöltése</button>
      <label className="air-km-toggle"><input type="checkbox" checked={kmMode} onChange={event => setKmMode(event.target.checked)} /> KM-nézet</label>
      {message && <p role="alert">{message}</p>}
    </div>
    {character && !saved.blocked
      ? <AlabastromCodex key={character.id} character={character} updateCharacter={updateCharacter} canAdjudicate={kmMode} />
      : <p className="air-character" role="status">{saved.blocked ? "A karaktermentés nem olvasható." : "Az Alabástrom kódex megnyitásához válassz egy mentett KÁOSZ-karaktert."}</p>}
  </main>;
}

createRoot(document.getElementById("root")).render(<StandaloneCodex />);
