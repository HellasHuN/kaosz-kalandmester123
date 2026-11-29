import { spells } from "../varazslatAdatok.js";
import {
  academicMagicTrial, availableMagicEp, finishSacredSpell, magicLimits, recordAcquisition,
  sacredMagicTrial, spellAccess, spellCost, spellReadiness, readMagic,
} from "../magiaSzabalyok.js";
import { percentileResult } from "../teszt/trials.js";
import { academicAccess, setAcademicGrant } from "../teszt/academic.js";

export const codexOrder = [
  "Összesített kódex", "Kódexfüggetlen", "Skarlát", "Azúr", "Alabástrom", "Gránit",
  "Smaragd", "Fekete", "Ezüst", "Kígyókő", "Arany",
];

export const catalog = [...new Map(spells.filter(spell => codexOrder.includes(spell.codex))
  .map(spell => [spell.id, spell])).values()];

const knownIds = ["langhivas", "tuznyil", "tuzgolyo", "tuzfal", "langpajzs", "varazslovedek",
  "magia-erzekelese", "sebgyogyitas", "sebokozas", "esszencia-erzekelese"];

export function initialMage() {
  const character = {
    id: "magia-demo", name: "Arel", race: "Ember", stats: [60, 60, 70, 100, 55],
    skills: { "Mágiahasználat (akadémikus)": 7, Mágiaelmélet: 7, Esszenciafelszabadítás: 7, "Elhivatottság*": 5 },
  };
  const { activeEp, shield } = magicLimits(character);
  character.magic = readMagic({ magic: {
    activeEp, shield, patron: "A tesztkarakter papsága", sacredCodices: ["Kódexfüggetlen", "Skarlát"],
    acquisitions: knownIds.map(id => ({ spellId: `official:${id}`, form: "academic" })),
    castingLog: [],
  } });
  return character;
}

export function codexStatus(codex, entries = catalog) {
  if (codex === codexOrder[0] || entries.some(spell => spell.codex === codex)) return "available";
  return "missing";
}

const fold = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("hu");

export function getRows(character, magic, { query = "", codex = codexOrder[0], type = "", known = false, form = "academic" } = {}) {
  const needle = fold(query.trim());
  return catalog.filter(spell => (codex === codexOrder[0] || spell.codex === codex) &&
      (!type || spell.type === type) && fold(`${spell.name} ${spell.codex} ${spell.type}`).includes(needle))
    .flatMap(spell => {
      const access = spellAccess(character, magic, spell, form);
      const understood = access.recorded || !access.needsAcquisition || form === "sacred";
      return access.allowed && (!known || understood) ? [{ spell, access, understood }] : [];
    });
}

function preparedSpell(spell, context) {
  const { km, approvedEp, approvedDifficulty } = context;
  if (!km || (spell.ep?.kind !== "variable" && Number.isInteger(spell.difficulty))) return spell;
  const ep = spell.ep?.kind === "variable" && Number.isSafeInteger(approvedEp) && approvedEp >= 0
    ? { kind: "fixed", amount: approvedEp } : spell.ep;
  const difficulty = !Number.isInteger(spell.difficulty) && Number.isSafeInteger(approvedDifficulty) &&
    approvedDifficulty > 0 && approvedDifficulty <= 12 ? approvedDifficulty : spell.difficulty;
  return { ...spell, ep, difficulty };
}

export function castPreview(character, magic, spell, form, context) {
  const prepared = preparedSpell(spell, context);
  const cost = spellCost(prepared, form, context);
  const trial = form === "sacred" ? sacredMagicTrial(character, cost.difficulty)
    : academicMagicTrial(character, magic, spell, cost.difficulty);
  const readiness = spellReadiness(character, magic, prepared, form, context);
  const reasons = [...readiness.reasons];
  if (spell.fp && !context.fpConfirmed) reasons.push("A külön Fp-költség elszámolását erősítsd meg.");
  if (trial.target == null) reasons.push("A próba célszáma még nem állapítható meg.");
  return { ...cost, ...trial, reasons, ready: reasons.length === 0 };
}

export function requestFormula(character, magic, spell, context) {
  const prepared = preparedSpell(spell, context);
  if (!spellAccess(character, magic, spell, "sacred").allowed || !context.conditionsConfirmed) return magic;
  const next = recordAcquisition(character, magic, prepared, "sacred", context);
  if (next === magic) return magic;
  const { approvedEp, approvedDifficulty, referenceSpellId } = context;
  const entry = { ...next.acquisitions.at(-1), parameters: { approvedEp, approvedDifficulty, referenceSpellId } };
  return { ...next, acquisitions: [...next.acquisitions.slice(0, -1), entry] };
}

export function resolveCast(character, magic, spell, form, context, { id, roll, recordedAt }) {
  if (!id || magic.castingLog?.some(entry =>
    entry.id === id || (entry.status === "pending" && entry.spellId === spell.id && entry.form === form)) || !spellAccess(character, magic, spell, form).allowed) return magic;
  const preview = castPreview(character, magic, spell, form, context);
  const outcome = percentileResult(preview.target, roll);
  if (!preview.ready || outcome === "invalid") return magic;
  const pending = outcome === "critical-failure";
  const prepared = preparedSpell(spell, context);
  let next = magic;
  if (!pending) {
    next = form === "sacred" ? finishSacredSpell(character, magic, prepared, context, true)
      : { ...magic, activeEp: magic.activeEp - preview.ep };
    if (form === "sacred" && !spell.evilPrayer && next === magic) return magic;
    if (form === "sacred" && spell.evilPrayer) next = { ...magic, activeEp: magic.activeEp - preview.ep };
  }
  return { ...next, castingLog: [...(magic.castingLog ?? []), {
    id, spellId: spell.id, spellName: spell.name, form, ep: preview.ep, outcome, roll, target: preview.target,
    recordedAt, status: pending ? "pending" : "resolved", remainingEp: next.activeEp,
  }] };
}

export function adjudicateCast(character, magic, id, epLoss, consequence, km) {
  const record = magic.castingLog.find(entry => entry.id === id && entry.status === "pending");
  if (!km || !record || !Number.isSafeInteger(epLoss) || epLoss < 0 || !consequence.trim()) return magic;
  const own = record.form === "sacred" ? magic.acquisitions.find(entry =>
    entry.form === record.form && entry.spellId === record.spellId) : undefined;
  const available = availableMagicEp(character, magic, own);
  if (available == null || epLoss > available) return magic;
  return { ...magic, activeEp: magic.activeEp - epLoss,
    acquisitions: magic.acquisitions.filter(entry => entry !== own),
    castingLog: magic.castingLog.map(entry => entry === record
      ? { ...entry, status: "adjudicated", epLoss, consequence: consequence.trim(), remainingEp: magic.activeEp - epLoss }
      : entry),
  };
}

export function canGrantFormula(character, magic, spell) {
  if (academicAccess(magic, spell).allowed) return spellAccess(character, magic, spell, "academic").allowed;
  const granted = setAcademicGrant(character, magic, spell, true);
  return spellAccess(character, granted, spell, "academic").allowed;
}

export function grantFormula(character, magic, spell, km) {
  return km && canGrantFormula(character, magic, spell) ? setAcademicGrant(character, magic, spell, true) : magic;
}
