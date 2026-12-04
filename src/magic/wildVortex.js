import { formRequirements, wildControlTarget, wildEnergyStatus } from "../magiaSzabalyok.js";

const percentile = value => Number.isInteger(value) && value >= 1 && value <= 100;
const nonnegative = value => Number.isFinite(value) && value >= 0;
const text = value => typeof value === "string" && value.trim().length > 0;
const eligible = (character, magic) => !formRequirements(character, magic, "wild").length;

// Alapkönyv, printed p. 157. Above 100 the printed table gives no entry.
const outcomes = [
  [1, "A tervezett hatás"], [5, "Az esszencia eloszlik"],
  [10, "Egy személyre ható kedvező varázslat"], [20, "Egy személyre ható közömbös varázslat"],
  [40, "Egy személyre ható kedvezőtlen varázslat"], [60, "Egy személyt sebző varázslat"],
  [65, "Kedvező területi hatás"], [70, "Közömbös területi hatás"],
  [85, "Kedvezőtlen területi hatás"], [95, "Romboló vagy sebző területi hatás"],
  [99, "Maradandó kaotikus környezeti változás"], [100, "Az esszenciaszörnyek megölik a vadmágust. Nincs sorsdobás."],
];

export function wildTable(value) {
  if (!Number.isInteger(value) || value < 1) return "";
  return outcomes.find(([max]) => value <= max)?.[1] ?? "Táblázaton kívüli érték. A KM dönt.";
}

export function validWildRequest(entry) {
  return entry && text(entry.id) && text(entry.name) && text(entry.description);
}

export function submitWild(character, magic, request) {
  const effects = [...(magic.wildRequests ?? []), ...(magic.wildEffects ?? [])];
  if (!eligible(character, magic) || !validWildRequest(request) || effects.some(e => e.id === request.id)) return magic;
  return { ...magic, wildRequests: [...(magic.wildRequests ?? []), request] };
}

export function approveWild(character, magic, id, ep, difficulty, gm) {
  const pending = magic.wildRequests ?? [];
  const request = pending.find(item => item.id === id);
  if (!gm || !eligible(character, magic) || !request || !nonnegative(ep) || !Number.isInteger(difficulty) || difficulty < 1) return magic;
  return { ...magic, wildRequests: pending.filter(item => item.id !== id),
    wildEffects: [...(magic.wildEffects ?? []), { ...request, ep, difficulty }] };
}

export function castWild(character, magic, action, gm) {
  const effect = (magic.wildEffects ?? []).find(item => item.id === action.effectId);
  const events = magic.wildEvents ?? [];
  if (!eligible(character, magic) || !effect || !nonnegative(effect.ep) || !text(action.id) ||
      events.some(e => e.id === action.id) || !percentile(action.roll)) return magic;
  const target = wildControlTarget(character, effect.difficulty);
  if (target === null && !(gm && typeof action.kmSuccess === "boolean")) return magic;
  const risk = wildEnergyStatus(character, magic, effect.ep);
  const overflow = risk?.state === "overflow";
  if (risk && !(gm && overflow && nonnegative(action.debit) && action.debit <= effect.ep)) return magic;
  const debit = overflow ? action.debit : effect.ep;
  if (!nonnegative(magic.activeEp) || debit > magic.activeEp) return magic;
  const success = target === null ? action.kmSuccess : action.roll <= target;
  const event = { id: action.id, kind: "cast", name: effect.name, roll: action.roll, target, difficulty: effect.difficulty,
    ep: effect.ep, debit, success, overflow, previousEp: magic.activeEp, remainingEp: magic.activeEp - debit };
  return { ...magic, activeEp: event.remainingEp, wildEvents: [...events, event] };
}

export function recordEruption(character, magic, action, gm) {
  const events = magic.wildEvents ?? [];
  if (!gm || !eligible(character, magic) || !text(action.id) || events.some(e => e.id === action.id) ||
      !["good", "neutral", "bad"].includes(action.zone)) return magic;
  const attempt = action.zone === "good" && action.controlRoll != null;
  const target = wildControlTarget(character, 10);
  if (attempt && (!percentile(action.controlRoll) || target == null)) return magic;
  const controlled = attempt && action.controlRoll <= target;
  if (!controlled && !percentile(action.tableRoll)) return magic;
  const total = controlled ? null : action.tableRoll + (action.zone === "bad" ? 25 : 0);
  if (!text(action.decision)) return magic;
  const event = { id: action.id, kind: "eruption", name: "Spontán kitörés", zone: action.zone, controlled,
    controlRoll: attempt ? action.controlRoll : null, target: attempt ? target : null,
    tableRoll: controlled ? null : action.tableRoll, total, decision: action.decision.trim() };
  return { ...magic, wildEvents: [...events, event] };
}

export function resolveBacklash(character, magic, id, roll, decision, gm) {
  const events = magic.wildEvents ?? [];
  const entry = events.find(e => e.id === id);
  if (!eligible(character, magic) || !gm || !entry || entry.kind !== "cast" || entry.success || entry.decision ||
      !percentile(roll) || !text(decision)) return magic;
  return { ...magic, wildEvents: events.map(e => e.id === id ? { ...e, tableRoll: roll, decision: decision.trim() } : e) };
}

function validWildEvent(entry) {
  if (!entry || !text(entry.id) || !text(entry.name)) return false;
  if (entry.kind === "cast") {
    return percentile(entry.roll) && (entry.target === null || nonnegative(entry.target)) &&
      typeof entry.success === "boolean" && typeof entry.overflow === "boolean" &&
      nonnegative(entry.ep) && nonnegative(entry.debit) && nonnegative(entry.remainingEp) &&
      nonnegative(entry.previousEp) && entry.previousEp - entry.debit === entry.remainingEp &&
      (entry.decision === undefined || (percentile(entry.tableRoll) && text(entry.decision)));
  }
  return entry.kind === "eruption" && ["good", "neutral", "bad"].includes(entry.zone) &&
    typeof entry.controlled === "boolean" && text(entry.decision) &&
    (entry.controlRoll == null || percentile(entry.controlRoll)) &&
    (entry.controlled ? entry.zone === "good" && percentile(entry.controlRoll) && entry.total === null :
      percentile(entry.tableRoll) && entry.total === entry.tableRoll + (entry.zone === "bad" ? 25 : 0));
}

const validList = (value, check) => Array.isArray(value) && value.every(check) && new Set(value.map(e => e.id)).size === value.length;
export const validWildRequests = value => validList(value, validWildRequest);
export const validWildEvents = value => validList(value, validWildEvent);
