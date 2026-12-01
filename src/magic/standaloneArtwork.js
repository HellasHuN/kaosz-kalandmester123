import { spells } from "../varazslatAdatok.js";
import { effects as independent } from "./independentEffects.js";
import { effects as scarlet } from "../scarlet/effects.js";
import { formulas as granite } from "../granit/formulas.js";
import { emeraldEffects as emerald } from "../emerald/effects.js";
import { formulas as silver } from "../ezust/formulas.js";
import { formulas as serpent } from "./kigyoko/formulas.js";
import black from "../fekete-kodex/descriptions.json" with { type: "json" };
import { catalog as golden } from "../arany/catalog.js";

const files = import.meta.glob(["../fekete-kodex/art/*.webp", "../ezust/art/*.webp",
  "./kigyoko/art/*.webp", "../emerald/assets/*.webp", "../scarlet/scarlet-backdrop.webp"],
  { eager: true, import: "default", query: "?url" });
const publicFiles = new Set(Object.keys(import.meta.glob("../../public/**/*.webp")).map(path => path.slice("../../public/".length)));
const publicAsset = path => publicFiles.has(path) ? `${import.meta.env.BASE_URL}${path}` : undefined;
const publicFolders = {
  Kódexfüggetlen: "magic-independent", Skarlát: "magic-scarlet", Azúr: "magic-azure",
  Alabástrom: "magic-alabastrom", Gránit: "granit", Smaragd: "magic-emerald", Arany: "arany",
};
const silverIds = spells.filter(spell => spell.codex === "Ezüst").map(spell => spell.id);
const effects = {
  Kódexfüggetlen: independent, Skarlát: scarlet, Gránit: Object.fromEntries(granite.map(row => [row.key, row.effect])),
  Smaragd: emerald, Ezüst: Object.fromEntries(Object.entries(silver).map(([key, row]) => [key, row.details])),
  Kígyókő: Object.fromEntries(serpent.map(row => [row.key, row.effect])),
  Arany: Object.fromEntries(golden.map(row => [row.key, row.effect])),
};

export function spellText(spell, edition = false) {
  return (edition && spell.codex === "Fekete" ? black[spell.id] : effects[spell.codex]?.[spell.id.slice(9)]) ?? spell.note;
}

export function spellArt(spell) {
  const id = spell.id.slice(9);
  const folder = publicFolders[spell.codex];
  if (folder) return publicAsset(`${folder}/${id}.webp`);
  if (spell.codex === "Fekete") return files[`../fekete-kodex/art/${id}.webp`];
  if (spell.codex === "Ezüst") return files[`../ezust/art/spell-${silverIds.indexOf(spell.id)}.webp`];
  if (spell.codex === "Kígyókő") return files[`./kigyoko/art/${id}.webp`];
}

export function codexArt(codex) {
  const covers = {
    Kódexfüggetlen: "../../public/magic-independent/vault.webp", Skarlát: "../scarlet/scarlet-backdrop.webp", Azúr: "../../public/azure-standalone/submerged-ruins.webp",
    Gránit: "../../public/granit/stronghold.webp", Smaragd: "../emerald/assets/sacred-forest.webp",
    Fekete: "../fekete-kodex/art/crypt.webp", Ezüst: "../ezust/art/observatory.webp",
    Kígyókő: "./kigyoko/art/serpent.webp", Arany: "../../public/arany/vault.webp",
  };
  return (covers[codex]?.startsWith("../../public/") ? publicAsset(covers[codex].slice(13)) : files[covers[codex]]) ?? spellArt(spells.find(spell => spell.codex === codex) ?? { id: "", codex });
}
