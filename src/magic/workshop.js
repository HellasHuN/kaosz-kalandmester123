import { resolveSpellEffect } from "./resolvedEffects.js";
import { theoryAllowsPattern } from "./patterns.js";
import { maxHealth } from "../eletero.js";
import { editionQuote } from "./editionParameters.js";
import { airCost, airSpellsById } from "../alabastrom/rules.js";
import { spells } from "../varazslatAdatok.js";
import {
  formRequirements, academicMagicTrial, availableMagicEp, blackOverflowApproved, finishSacredSpell, magicLimits, recordAcquisition,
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

export function workshopForms(character, magic) {
  const paths = ["academic", "sacred", "free", "wild"].filter(form =>
    formRequirements(character, magic, form).length === 0);
  return paths.length ? paths : ["practical"];
}

export function getRows(character, magic, { query = "", codex = codexOrder[0], type = "", known = false, form = "academic", km = false, testAccess = false } = {}) {
  const needle = fold(query.trim());
  const source = form === "practical" ? spells.filter(spell => spell.codex === "Praktikus mágia") : catalog;
  const needsTheory = form === "free" || form === "wild";
  return source.filter(spell => (!needsTheory || theoryAllowsPattern(character, spell)) && (codex === codexOrder[0] || spell.codex === codex) &&
      (!type || spell.type === type) && fold(`${spell.name} ${spell.codex} ${spell.type}`).includes(needle))
    .flatMap(spell => {
      const access = spellAccess(character, magic, spell, form, { testAccess });
      if (form === "practical" && !(access.allowed && (access.recorded || access.fromScroll))) return [];
      if (form === "sacred" && !access.allowed) return [];
      const understood = form === "academic" ? access.allowed && (access.automatic || access.recorded || access.temporary)
        : access.recorded || access.temporary || !access.needsAcquisition || form === "sacred";
      return (access.allowed || access.recorded || km) && (!known || understood) ? [{ spell, access, understood }] : [];
    });
}

function preparedSpell(character, spell, form, context) {
  const edition = editionQuote(character, spell, form, context);
  if (edition !== undefined) {
    const valid = Number.isSafeInteger(edition?.ep) && edition.ep >= 0;
    return { ...spell, edition, difficulty: edition?.difficulty ?? spell.difficulty,
      ep: valid ? { kind: "fixed", amount: edition.ep } : { kind: "variable" } };
  }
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

function chainIssue(character, magic, spell, form, context) {
  const chain = magic.silverChain;
  if (chain && (chain.spellId !== spell.id || chain.form !== form)) {
    return "A láncolt formulát kell következőként varázsolni.";
  }
  const linkedId = context.editionRules && spell.id === "official:kesleltetes"
    ? context.editionValues?.linked ?? "official:levitalas" : undefined;
  if (!linkedId) return "";
  const linked = catalog.find(item => item.id === linkedId && item.codex === "Ezüst" && item.id !== spell.id);
  const access = linked && spellAccess(character, magic, linked, form, context);
  return access?.allowed && (access.automatic || access.recorded || access.temporary) ? "" : "A láncolt formulához használati jogosultság szükséges.";
}

function blackFp(spell, edition) {
  if (spell.codex !== "Fekete" || !edition || edition.source === "permanent") return null;
  const maximum = typeof edition.fp === "object" ? edition.fp.count * edition.fp.sides : edition.fp;
  return Number.isSafeInteger(maximum) && maximum > 0 ? { maximum, ...edition } : null;
}

function blackFpIssue(character, fp, context) {
  if (!fp) return "";
  const external = context.blackExternalFp ?? 0;
  if (!Number.isSafeInteger(external) || external < 0 ||
      (external > 0 && (fp.source !== "mixed" || !context.blackContact || external > (fp.externalLimit ?? fp.maximum)))) {
    return "A külső Fp forrását és mennyiségét ellenőrizni kell.";
  }
  return fp.source !== "target" && fp.maximum - external > (character.currentFp ?? maxHealth(character))
    ? "Nincs elegendő saját Fp ehhez a formulához." : "";
}

export function castPreview(character, magic, spell, form, context) {
  const prepared = preparedSpell(character, spell, form, context);
  const cost = spellCost(prepared, form, context);
  const trialFor = (difficulty, modifier) => form === "sacred" ? sacredMagicTrial(character, difficulty, modifier)
    : academicMagicTrial(character, magic, spell, difficulty, modifier);
  const trial = trialFor(cost.difficulty, prepared.edition?.modifier);
  const embeddedTarget = prepared.edition?.embedded &&
    trialFor(prepared.edition.embedded.difficulty, prepared.edition.embeddedModifier).target;
  const readiness = spellReadiness(character, magic, prepared, form, context);
  const reasons = [...readiness.reasons];
  const chainProblem = chainIssue(character, magic, spell, form, context);
  if (chainProblem) reasons.push(chainProblem);
  const fp = blackFp(spell, prepared.edition);
  const fpProblem = blackFpIssue(character, fp, context);
  if (fpProblem) reasons.push(fpProblem);
  if ((spell.fp || fp) && !context.fpConfirmed) reasons.push("A külön Fp-költség elszámolását erősítsd meg.");
  if (trial.target == null) reasons.push("A próba célszáma még nem állapítható meg.");
  const overflowFp = blackOverflowApproved(spell, context) && cost.ep > magicLimits(character).release ? 2 * cost.ep : 0;
  return { ...cost, ...trial, edition: prepared.edition, blackFp: fp, embeddedTarget, overflowFp, reasons, ready: reasons.length === 0 };
}

export function requestFormula(character, magic, spell, context) {
  const prepared = preparedSpell(character, spell, "sacred", context);
  if (!spellAccess(character, magic, spell, "sacred").allowed || !context.conditionsConfirmed) return magic;
  const next = recordAcquisition(character, magic, prepared, "sacred", context);
  if (next === magic) return magic;
  const { approvedEp, approvedDifficulty, referenceSpellId, editionValues } = context;
  const entry = { ...next.acquisitions.at(-1), parameters: { approvedEp, approvedDifficulty, referenceSpellId, ...(editionValues && { editionValues }) } };
  return { ...next, acquisitions: [...next.acquisitions.slice(0, -1), entry] };
}

export function resolveCast(character, magic, spell, form, context, attempt) {
  if (context.interrupted) return magic;
  const cost = castPreview(character, magic, spell, form, context).ep;
  const effect = resolveSpellEffect(spell, context, cost, attempt);
  if (!effect && (context.effect || ["official:gyorsitas", "official:sebgyogyitas"].includes(spell.id))) return magic;
  let next = settleCast(character, magic, spell, form, context, attempt);
  if (effect && next !== magic) next = { ...next, castingLog: next.castingLog.map(record =>
    record.id === attempt.id && !record.status ? { ...record, effect } : record) };
  if (next === magic || (!context.editionRules && !magic.silverChain)) return next;
  const edition = editionQuote(character, spell, form, context);
  const { overflowFp, embeddedTarget, blackFp: fp, target } = castPreview(character, magic, spell, form, context);
  const fpTotal = !attempt.manual && fp && percentileResult(target, attempt.roll) === "success"
    ? typeof fp.fp === "object" ? attempt.fpDice.reduce((sum, die) => sum + die, 0) : fp.fp
    : 0;
  const externalFp = fpTotal && (fp.source === "target" ? fpTotal : Math.min(fpTotal, context.blackExternalFp ?? 0));
  const ownFp = fpTotal - externalFp;
  const delay = context.editionRules && spell.id === "official:kesleltetes"
    ? 50 * (context.editionValues?.units ?? 1) : 0;
  const creation = delay > 0 && next.activeEp < magic.activeEp;
  const linked = creation ? {
    spellId: context.editionValues?.linked ?? "official:levitalas", form, delay,
  } : null;
  if (!edition && !overflowFp && !linked && !magic.silverChain) return next;
  const result = Object.fromEntries(Object.entries({
    duration: edition?.duration, power: edition?.power, range: edition?.range,
    detail: edition?.effect || edition?.detail, fpCost: edition?.fpText,
  }).filter(([, value]) => value != null && value !== ""));
  return { ...next, ...((linked || magic.silverChain) && { silverChain: linked }), castingLog: next.castingLog.map(entry => entry.id === attempt.id
    ? { ...entry, formulaResult: result, ...(overflowFp && { overflowFp }),
      ...(fpTotal && { ownFp, externalFp }),
      ...(linked && { linkedSpellId: linked.spellId, delay: linked.delay }),
      ...(magic.silverChain && { delayedBy: magic.silverChain.delay }),
      ...(embeddedTarget != null && !attempt.manual && { embeddedTarget, embeddedRoll: attempt.embeddedRoll }) } : entry) };
}

function settleCast(character, magic, spell, form, context, { id, roll, embeddedRoll, fpDice, manual = false, recordedAt }) {
  if (!id || chainIssue(character, magic, spell, form, context) || magic.castingLog?.some(entry => entry.id === id ||
    (entry.status === "pending" && entry.spellId === spell.id && (entry.form ?? "academic") === form))) return magic;
  const prepared = preparedSpell(character, spell, form, context);
  const fp = blackFp(spell, prepared.edition);
  if (!manual && fp && typeof fp.fp === "object" &&
      (!Array.isArray(fpDice) || fpDice.length !== fp.fp.count || fpDice.some(die =>
        !Number.isSafeInteger(die) || die < 1 || die > fp.fp.sides))) return magic;
  if (!manual && prepared.edition?.embedded) {
    const preview = castPreview(character, magic, spell, form, context);
    const primary = percentileResult(preview.target, roll);
    const nested = percentileResult(preview.embeddedTarget, embeddedRoll);
    if (!preview.ready || primary === "invalid" || nested === "invalid") return magic;
    if (primary !== "success" || nested !== "success") {
      const critical = primary === "critical-failure" || nested === "critical-failure";
      return { ...magic, castingLog: [...(magic.castingLog ?? []), {
        id, spellId: spell.id, spellName: spell.name, form, roll, target: preview.target, recordedAt,
        outcome: critical ? "critical-failure" : "failure", status: "pending",
      }] };
    }
  }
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
    { id, roll, recordedAt, fpConfirmed: context.fpConfirmed, damageDice: context.damageDice });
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
