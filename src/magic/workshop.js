import { airCost, airSpellsById } from "../alabastrom/rules.js";
import { spells } from "../varazslatAdatok.js";
import {
  academicMagicTrial, availableMagicEp, finishSacredSpell, recordAcquisition,
  sacredMagicTrial, spellAccess, spellCost, spellReadiness,
} from "../magiaSzabalyok.js";
import { percentileResult } from "../teszt/trials.js";
import { logAcademicCasting, recordAcademicPendingFailure, adjudicateAcademicFailure } from "../teszt/sacredCasting.js";
import { setAcademicGrant } from "../teszt/academic.js";

export const codexOrder = [
  "Összesített kódex", "Kódexfüggetlen", "Skarlát", "Azúr", "Alabástrom", "Gránit",
  "Smaragd", "Fekete", "Ezüst", "Kígyókő", "Arany",
];

export const catalog = [...new Map(spells.filter(spell => codexOrder.includes(spell.codex))
  .map(spell => [spell.id, spell])).values()];

export function codexStatus(codex, entries = catalog) {
  if (codex === codexOrder[0] || entries.some(spell => spell.codex === codex)) return "available";
  return "missing";
}

const fold = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("hu");

export function getRows(character, magic, { query = "", codex = codexOrder[0], type = "", known = false, form = "academic", km = false, testAccess = false } = {}) {
  const needle = fold(query.trim());
  return catalog.filter(spell => (codex === codexOrder[0] || spell.codex === codex) &&
      (!type || spell.type === type) && fold(`${spell.name} ${spell.codex} ${spell.type}`).includes(needle))
    .flatMap(spell => {
      const access = spellAccess(character, magic, spell, form, { testAccess });
      const understood = access.recorded || access.temporary || !access.needsAcquisition || form === "sacred";
      return (access.allowed || access.recorded || km) && (!known || understood) ? [{ spell, access, understood }] : [];
    });
}

function preparedSpell(spell, context) {
  const { km, approvedEp, approvedDifficulty } = context;
  const air = airSpellsById.get(spell.id);
  if (spell.ep?.kind === "variable" && air?.input) {
    const amount = airCost(air, context.units, context.target);
    return amount == null ? spell : { ...spell, ep: { kind: "fixed", amount } };
  }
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

export function resolveCast(character, magic, spell, form, context, { id, roll, manual = false, recordedAt }) {
  if (!id || magic.castingLog?.some(entry => entry.id === id ||
    (entry.status === "pending" && entry.spellId === spell.id && (entry.form ?? "academic") === form))) return magic;
  const prepared = preparedSpell(spell, context);
  if (form === "sacred") {
    if (manual && !context.km) return magic;
    const preview = castPreview(character, magic, spell, form, context);
    if (!(manual ? spellReadiness(character, magic, prepared, form, context).state === "ready" : preview.ready)) return magic;
    const outcome = manual ? "Kézi KM-elbírálás" : percentileResult(preview.target, roll);
    const record = { id, spellId: spell.id, spellName: spell.name, form, outcome, recordedAt };
    if (outcome === "failure" || outcome === "critical-failure") return { ...magic, castingLog: [...(magic.castingLog ?? []),
      { ...record, roll, target: preview.target, status: "pending" }] };
    if (outcome === "invalid") return magic;
    const next = spell.evilPrayer ? { ...magic, activeEp: magic.activeEp - preview.ep }
      : finishSacredSpell(character, magic, prepared, context, true);
    if (next === magic) return magic;
    return { ...next, castingLog: [...(magic.castingLog ?? []), {
      ...record, ...(manual ? {} : { roll, target: preview.target }),
      previousEp: magic.activeEp, remainingEp: next.activeEp,
    }] };
  }
  if (manual) return context.km
    ? logAcademicCasting(character, magic, prepared, context, { id, method: "manual", recordedAt }) : magic;
  const preview = castPreview(character, magic, spell, form, context);
  if (!preview.ready) return magic;
  const outcome = percentileResult(preview.target, roll);
  if (outcome === "success") return logAcademicCasting(character, magic, prepared, context,
    { id, roll, recordedAt, fpConfirmed: context.fpConfirmed });
  if (outcome === "failure" || outcome === "critical-failure")
    return recordAcademicPendingFailure(character, magic, prepared, context, { id, roll, recordedAt });
  return magic;
}

export function adjudicateCast(character, magic, id, epLoss, consequence, km) {
  if (!km) return magic;
  const record = magic.castingLog?.find(entry => entry.id === id && entry.status === "pending");
  if (record?.form !== "sacred") return adjudicateAcademicFailure(character, magic, { id, epLoss, consequence,
    adjudicatedAt: new Date().toISOString() });
  const reservation = magic.acquisitions.find(entry => entry.form === "sacred" && entry.spellId === record.spellId);
  if (!Number.isFinite(epLoss) || epLoss < 0 || epLoss > (availableMagicEp(character, magic, reservation) ?? -1) ||
      !consequence?.trim() || consequence.length > 1000) return magic;
  const remainingEp = magic.activeEp - epLoss;
  return { ...magic, activeEp: remainingEp, acquisitions: magic.acquisitions.filter(entry => entry !== reservation),
    castingLog: magic.castingLog.map(entry => entry === record ? { ...entry, status: "adjudicated",
      previousEp: magic.activeEp, remainingEp, consequence: consequence.trim(), adjudicatedAt: new Date().toISOString() } : entry) };

}

export function canGrantFormula(character, magic, spell) {
  return !magic.acquisitions.some(entry => entry.spellId === spell.id && entry.form === "academic");
}

export function grantFormula(character, magic, spell, km) {
  return km && canGrantFormula(character, magic, spell) ? setAcademicGrant(character, magic, spell, true) : magic;
}
