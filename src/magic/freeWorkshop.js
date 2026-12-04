import { formRequirements, spellAccess, spellCost } from "../magiaSzabalyok.js";
import { theoryAllowsPattern } from "./patterns.js";
import { catalog } from "./workshop.js";

const spells = new Map(catalog.map(spell => [spell.id, spell]));
export const patternName = id => spells.get(id)?.name ?? id;

export function validFreeRequest(entry) {
  return entry && typeof entry.id === "string" && entry.id.length > 0 &&
    typeof entry.name === "string" && entry.name.trim().length > 0 &&
    typeof entry.description === "string" && entry.description.trim().length > 0 &&
    Array.isArray(entry.patternIds) && entry.patternIds.every(id => typeof id === "string") &&
    new Set(entry.patternIds).size === entry.patternIds.length && typeof entry.equivalent === "boolean" &&
    (!entry.equivalent || entry.patternIds.length === 1);
}

export function freeQuote(request) {
  const spell = request.equivalent && request.patternIds.length === 1 && spells.get(request.patternIds[0]);
  return spell ? spellCost(spell, "free") : { difficulty: null, ep: null };
}

function eligible(character, magic, request) {
  return validFreeRequest(request) && !formRequirements(character, magic, "free").length &&
    request.patternIds.every(id => {
      const spell = spells.get(id);
      return spell && theoryAllowsPattern(character, spell) && spellAccess(character, magic, spell, "free").allowed;
    });
}

export function submitFreeRequest(character, magic, request) {
  const pending = magic.freeEffectRequests ?? [];
  if (!eligible(character, magic, request) || [...pending, ...(magic.freeEffects ?? [])].some(effect => effect.id === request.id)) return magic;
  return { ...magic, freeEffectRequests: [...pending, request] };
}

export function approveFreeEffect(character, magic, request, values, kmEditing, direct = false) {
  if (!kmEditing) return magic;
  const pending = magic.freeEffectRequests ?? [];
  const source = direct ? request : pending.find(effect => effect.id === request.id);
  if (!source || !eligible(character, magic, source) || (magic.freeEffects ?? []).some(effect => effect.id === source.id)) return magic;
  const quote = freeQuote(source);
  const difficulty = quote.difficulty ?? values.difficulty;
  const ep = quote.ep ?? values.ep;
  if (!Number.isSafeInteger(difficulty) || difficulty < 1 || !Number.isFinite(ep) || ep < 0) return magic;
  return { ...magic, freeEffectRequests: pending.filter(entry => entry.id !== source.id),
    freeEffects: [...(magic.freeEffects ?? []), { ...source, difficulty, ep }] };
}

export function validFreeRequests(value) {
  return Array.isArray(value) && value.every(validFreeRequest) && new Set(value.map(request => request.id)).size === value.length;
}
