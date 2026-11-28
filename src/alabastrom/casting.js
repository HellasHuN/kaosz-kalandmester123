import { academicMagicTrial, availableMagicEp, freeMagicTrial, magicLimits, readMagic, recordAcquisition, spellReadiness } from "../magiaSzabalyok.js";
import { devotionSkill } from "../elhivatottsag.js";
import { airCost, airDuration, airTrialOutcome } from "./rules.js";

export function airPreview(character, spell, form, value, target, conditionsConfirmed) {
  const magic = readMagic(character);
  const cost = airCost(spell, value, target);
  const pricedSpell = { ...spell, ep: { kind: "fixed", amount: cost ?? undefined } };
  const readiness = spellReadiness(character, magic, pricedSpell, form, { conditionsConfirmed });
  const trial = form === "academic"
    ? academicMagicTrial(character, magic, spell, spell.difficulty)
    : freeMagicTrial({ skills: { "Mágiahasználat (szabad)": character.skills?.[devotionSkill] } }, spell.difficulty);
  return { cost, trial, readiness };
}

export function applyAirResult(magic, event) {
  const log = magic.airCastingLog ?? [];
  if (log.some(entry => entry.id === event.id) || !Number.isSafeInteger(event.cost) ||
      !Number.isFinite(magic.activeEp) || event.cost < 0 || magic.activeEp < event.cost) return magic;
  const remainingEp = magic.activeEp - event.cost;
  return {
    ...magic,
    activeEp: remainingEp,
    acquisitions: event.reservation
      ? magic.acquisitions.filter(entry => entry !== event.reservation)
      : magic.acquisitions,
    airCastingLog: [...log, { ...event, previousEp: magic.activeEp, remainingEp }],
  };
}

export function castAirSpell(character, spell, params, attempt) {
  const magic = readMagic(character);
  const { form, value, target, conditionsConfirmed } = params;
  const { cost, trial, readiness } = airPreview(character, spell, form, value, target, conditionsConfirmed);
  if (cost == null || readiness.state !== "ready") return character;
  const reservation = form === "sacred"
    ? magic.acquisitions.find(entry => entry.form === "sacred" && entry.spellId === spell.id)
    : undefined;
  if ((availableMagicEp(character, magic, reservation) ?? -1) < cost) return character;
  if (reservation && (magic.airCastingLog ?? []).some(entry =>
    entry.spellId === spell.id && entry.form === "sacred" && entry.outcome === "pending")) return character;
  const outcome = attempt.roll == null ? "pending" : airTrialOutcome(trial.target, attempt.roll);
  if (outcome === "invalid") return character;
  const next = applyAirResult(magic, {
    ...attempt, spellId: spell.id, spellName: spell.name, form, value, target, reservation: outcome === "pending" ? undefined : reservation,
    targetNumber: trial.target, outcome, cost: outcome === "pending" ? 0 : cost,
    quotedCost: cost, duration: airDuration(spell, value, trial.level),
    status: ["pending", "backlash", "critical-failure"].includes(outcome) ? "pending" : "resolved",
    backlash: attempt.roll != null && attempt.roll - trial.target >= 30,
  });
  return next === magic ? character : { ...character, magic: next };
}

export function resolveAirReview(character, entryId, { success, consequence }) {
  const magic = readMagic(character);
  const entry = magic.airCastingLog?.find(item => item.id === entryId && item.status === "pending");
  if (!entry || !consequence.trim()) return character;
  let updated = magic;
  if (entry.outcome === "pending") {
    const reservation = entry.form === "sacred"
      ? magic.acquisitions.find(item => item.spellId === entry.spellId && item.form === "sacred")
      : undefined;
    if (entry.form === "sacred" && (reservation?.ep !== entry.quotedCost)) return character;
    if ((availableMagicEp(character, magic, reservation) ?? -1) < entry.quotedCost ||
        magicLimits(character).release < entry.quotedCost) return character;
    updated = applyAirResult({ ...magic, airCastingLog: magic.airCastingLog.filter(item => item !== entry) }, {
      ...entry, reservation, cost: entry.quotedCost, outcome: success ? "success" : "failure",
    });
  }
  return { ...character, magic: { ...updated, airCastingLog: updated.airCastingLog.map(item =>
    item.id === entryId ? { ...item, status: "resolved", consequence: consequence.trim() } : item) } };
}

export function requestAirSpell(character, spell, value, target) {
  const cost = airCost(spell, value, target);
  if (cost == null) return character;
  const magic = readMagic(character);
  const pricedSpell = { ...spell, ep: { kind: "fixed", amount: cost } };
  const next = recordAcquisition(character, magic, pricedSpell, "sacred", { units: value, target });
  return next === magic ? character : { ...character, magic: next };
}
