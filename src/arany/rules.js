import { academicMagicTrial } from "../magiaSzabalyok.js";
import { percentileResult } from "../teszt/trials.js";
import { catalog } from "./catalog.js";
export { catalog };

const numeric = (label, min = 1, max = 999, initial = min) => ({ label, min, max, initial });
const choices = (label, values) => ({ label, values, initial: Object.keys(values)[0] });
const line = label => ({ label, initial: "", text: true });

export function fields(spell, level, params = {}) {
  switch (spell.key) {
    case "tundertuz": return { count: numeric("Kijelölt célszemélyek (0 = legközelebbi)", 0, 3), target: line("Célszemélyek") };
    case "lathatatlansag": return { minutes: numeric("Időtartam (perc)"), target: line("Megérintett alany") };
    case "lathatatlansag-erzekelese": return { variant: choices("Érzékelés", { base: "10 m / 1 perc", double: "20 m / emelt változat" }) };
    case "illatorgia": return { count: numeric("Illatok száma"), mode: choices("Hatás", { create: "Létrehozás", alter: "Átalakítás", remove: "Eltüntetés", none: "Teljes szaghiány" }), target: line("Illatok és célterület") };
    case "langolo-runa": return { height: numeric("Rúnamagasság (méter)"), count: numeric("Rúnák száma", 1, 999, 2), target: line("Rúnafelirat") };
    case "buzfal": return { volume: numeric("Térfogat (m³)"), target: line("A fal alakja és helye") };
    case "illuzio-erzekelese": return { variant: choices("Vizsgált sáv", { base: "5 × 10 m", wide: "10 × 10 m", long: "5 × 20 m" }) };
    case "orzo-rem": return { hours: numeric("Őrzés (óra)"), mode: choices("Őrzött cél", { area: "Terület", object: "Tárgy", person: "Személy" }),
      ...((params.mode ?? "area") === "area" && { area: numeric("Terület (m²)", 1, level * 20) }), target: line("Őrzött hely, tárgy vagy személy") };
    case "arnyektolvaj": return { days: numeric("Időtartam (nap)", 1, 3), delay: numeric("Az árnyék eltűnéséig (perc)", 1, 10), target: line("Megérintett célpont") };
    default: return {};
  }
}

export function quote(spell, input = {}, level) {
  const controls = fields(spell, level, input);
  const params = {};
  for (const [key, field] of Object.entries(controls)) {
    const value = input[key] ?? field.initial;
    if (field.values ? !Object.hasOwn(field.values, value) : field.text ? typeof value !== "string" || value.length > 300 :
      !Number.isSafeInteger(value) || value < field.min || value > field.max) return null;
    params[key] = value;
  }
  let { duration, difficulty } = spell;
  let ep = spell.ep.amount;
  let breakdown = "Alapár";
  let effect = spell.effect;
  switch (spell.key) {
    case "tundertuz":
      ep = 6 * Math.max(1, params.count);
      breakdown = `6 Ep × ${Math.max(1, params.count)} célszemély`;
      duration = `${50 * level} szegmens`;
      break;
    case "lathatatlansag":
      ep = 10 * params.minutes;
      duration = `legfeljebb ${params.minutes} perc`;
      breakdown = `10 Ep × ${params.minutes} perc (errata)`;
      break;
    case "lathatatlansag-erzekelese": {
      const doubled = params.variant === "double";
      ep = doubled ? 40 : 20;
      difficulty = doubled ? 6 : 5;
      duration = doubled ? "legfeljebb 2 perc (a duplázás módja KM-döntés)" : "1 perc";
      effect = `Kékes aura mutatja a láthatatlan dolgokat ${doubled ? 20 : 10} méteren belül.`;
      breakdown = doubled ? "20 Ep × 2" : "Alapár";
      break;
    }
    case "illatorgia":
      ep = 5 * (params.mode === "none" ? 1 : params.count);
      breakdown = `5 Ep × ${ep / 5} illathatás`;
      break;
    case "langolo-runa":
      ep = Math.max(10 * params.height, 5 * params.count);
      breakdown = `Méretkeret: ${10 * params.height} Ep · rúnakeret: ${5 * params.count} Ep · a nagyobbik`;
      effect = `${params.count} rúna, ${params.height} m magasság, ${params.count} g foszfor. ${effect}`;
      break;
    case "buzfal":
      ep = 5 * params.volume;
      breakdown = `5 Ep × ${params.volume} m³`;
      break;
    case "illuzio-erzekelese":
      ep = params.variant === "base" ? 25 : 50;
      effect = `Vizsgált sáv: ${controls.variant.values[params.variant]}.`;
      breakdown = ep === 50 ? "25 Ep × 2" : "Alapár";
      break;
    case "orzo-rem":
      ep = 30 * params.hours;
      duration = `${params.hours} óra`;
      breakdown = `30 Ep × ${params.hours} óra`;
      break;
    case "arnyektolvaj":
      ep = 40 * params.days;
      duration = `${params.days} nap`;
      effect = `Az árnyék ${params.delay} perc után tűnik el, és a hatóidő végén visszatér.`;
      breakdown = `40 Ep × ${params.days} nap`;
      break;
  }
  return { ep, difficulty, duration, breakdown, effect, params };
}

export const initialState = {
  active: 150, maximum: 150, shield: 40, releaseRank: 10, arcaneRank: 10, devotion: 8,
  patron: true, codexPermission: true, km: true,
  learned: catalog.map(spell => spell.key), study: {}, requests: {}, log: [], result: null,
};
export const rank = (state, form) => form === "sacred" ? state.devotion : state.arcaneRank;
export const release = state => Math.round(state.maximum * state.releaseRank / 10);
export const freeEp = (state, except) => state.active - Object.entries(state.requests)
  .filter(([key]) => key !== except).reduce((total, [, item]) => total + item.cost.ep, 0);
export const targetNumber = (state, form, spell, difficulty) =>
  academicMagicTrial({ skills: { "Mágiahasználat (akadémikus)": rank(state, form) } }, {}, spell, difficulty).target;

export function resolve(target, roll) {
  const outcome = percentileResult(target, roll);
  return outcome === "success" && roll === 1 && target > 1 ? "critical-success" : outcome;
}

export const responses = {
  recognized: "Felismerte · a valódi illúzió fennmarad",
  resisted: "Ellenállt · az alanyra nincs személyes hatás",
  affected: "A hatás érvényesült",
};

export const outcomes = {
  success: "Sikeres varázslás", failure: "Sikertelen varázslás", "critical-success": "Abszolút siker",
  "critical-failure": "Fatális rontás", interrupted: "Megszakított varázslás",
};

export function eligibility(state, spell, form, cost, requesting = false) {
  if (!cost) return "Ellenőrizd a varázslat paramétereit.";
  if (!state.codexPermission) return "Ehhez a kódexhez nincs engedély.";
  if (form === "academic" && (!state.arcaneRank || (!state.learned.includes(spell.key) && !state.study[spell.key]))) return "A formula elsajátítása vagy KM által jóváhagyott gyakorlás szükséges.";
  if (form === "academic" && targetNumber(state, form, spell, cost.difficulty) == null) return "Ez a nehézség kívül esik a Smaragd Táblán.";
  if (form === "sacred" && (!state.patron || !state.devotion)) return "Papi engedély és Elhivatottság szükséges.";
  if (form === "sacred" && Boolean(state.requests[spell.key]) === requesting) return requesting ? "A formula már ki van kérve." : "Előbb kérd ki a formulát.";
  if (cost.ep > release(state) || cost.ep > freeEp(state, form === "sacred" && !requesting ? spell.key : undefined)) return "Kevés a szabad vagy felszabadítható Ep.";
  return "";
}

export function castingQuote(state, spell, form, params) {
  const cost = quote(spell, params, rank(state, form));
  const study = form === "academic" && state.study[spell.key];
  return cost && study ? { ...cost, difficulty: cost.difficulty + study.modifier } : cost;
}

function consequence(outcome, roll, target, spell) {
  if (outcome === "critical-success") return "KM-döntés: rendkívüli kedvező következmény (164. o.).";
  if (outcome === "critical-failure") return "Kötelező Sorsdobás. Jósors: spontán mágia. Semleges: visszahatás és kiégés. Balsors: KM által meghatározott súlyos következmény.";
  if (outcome === "interrupted") return "Az elkezdett varázslat megszakadt. A ráfordított Ep kiáramlott.";
  if (outcome === "failure") return roll != null && roll - target >= 30
    ? "Az Ep elvész. Spontán mágikus visszahatás, amelyet a KM bírál el (165. o.)."
    : "A formula nem jött létre. A ráfordított Ep és az elmondási idő elveszett.";
  if (spell.illusion === "Valódi illúzió" && roll != null && target - roll < 20) return "Tökéletlen valódi illúzió. Kételkedéskor Intelligencia-próba engedhető.";
  return "";
}

export function transition(state, action) {
  const spell = catalog.find(item => item.key === action.id);
  const form = action.form ?? "academic";
  if (action.type === "km") return { ...state, km: action.value === true };
  if (action.type === "permission" && state.km) {
    return { ...state, codexPermission: action.value === true };
  }
  if (action.type === "adjudicate" && state.km) {
    const note = action.note?.trim().slice(0, 500);
    if (!note) return state;
    const entry = state.log.find(item => item.token === action.token);
    if (!entry) return state;
    const illusion = catalog.find(item => item.key === entry.key)?.illusion;
    const created = ["success", "critical-success"].includes(entry.outcome);
    const permitted = created && (action.response === "affected" ||
      (action.response === "recognized" && illusion === "Valódi illúzió") ||
      (action.response === "resisted" && illusion === "Mentális illúzió"));
    const refund = action.refund === true && entry.outcome === "critical-success" && !entry.refund
      ? Math.min(entry.loss, state.maximum - state.active) : 0;
    const log = state.log.map(item => item === entry
      ? { ...item, note, response: permitted ? action.response : null, pending: false, refund: entry.refund || refund } : item);
    return { ...state, active: state.active + refund, log, result: log.find(entry => entry.token === state.result?.token) ?? state.result };
  }
  if (!spell || !["academic", "sacred"].includes(form)) return state;
  if (action.type === "learn" && state.km && state.codexPermission && state.arcaneRank) {
    const learned = state.learned.includes(spell.key) ? state.learned.filter(key => key !== spell.key) : [...state.learned, spell.key];
    const study = { ...state.study };
    delete study[spell.key];
    return { ...state, learned, study };
  }
  if (action.type === "study" && state.km && state.codexPermission && state.arcaneRank &&
      !state.learned.includes(spell.key) && Number.isInteger(action.required) && action.required >= 2 && action.required <= 10 &&
      Number.isInteger(action.modifier) && action.modifier >= 0 && action.modifier <= 11) {
    return { ...state, study: { ...state.study, [spell.key]: { required: action.required, modifier: action.modifier, streak: 0 } } };
  }
  if (action.type === "cancel-request") {
    const requests = { ...state.requests };
    delete requests[spell.key];
    return { ...state, requests };
  }
  const request = state.requests[spell.key];
  const cost = action.type === "cast" && form === "sacred" ? request?.cost : castingQuote(state, spell, form, action.params);
  if (eligibility(state, spell, form, cost, action.type === "request")) return state;
  if (action.type === "request" && form === "sacred") {
    return { ...state, requests: { ...state.requests, [spell.key]: { cost } } };
  }
  if (action.type !== "cast" || !action.token || state.log.some(entry => entry.token === action.token)) return state;
  const target = targetNumber(state, form, spell, cost.difficulty);
  const interruption = action.outcome === "interrupted" && (action.started || state.km);
  const outcome = interruption ? "interrupted" : action.roll == null
    ? (state.km && ["success", "failure"].includes(action.outcome) ? action.outcome : "invalid")
    : resolve(target, action.roll);
  if (outcome === "invalid") return state;
  const lesson = form === "academic" && state.study[spell.key];
  const learningFailure = Boolean(lesson && outcome === "failure");
  const result = {
    token: action.token, name: spell.name, key: spell.key, form, cost, roll: action.roll ?? null,
    target, outcome, loss: cost.ep, date: action.date ?? new Date().toISOString(),
    consequence: learningFailure ? "Rontott tanulási próba: az Ep elvész és spontán visszahatás következik." : consequence(outcome, action.roll, target, spell),
    pending: learningFailure || outcome.startsWith("critical-") || (outcome === "failure" && action.roll - target >= 30),
  };
  const requests = { ...state.requests };
  if (form === "sacred") delete requests[spell.key];
  const study = { ...state.study };
  let learned = state.learned;
  if (lesson) {
    const streak = outcome === "success" || outcome === "critical-success" ? lesson.streak + 1 : 0;
    if (streak >= lesson.required) {
      learned = [...learned, spell.key];
      delete study[spell.key];
      result.lesson = "A formula elsajátítva.";
    } else {
      study[spell.key] = { ...lesson, streak };
      result.lesson = `Elsajátítás: ${streak}/${lesson.required} egymást követő siker.`;
    }
  }
  return { ...state, active: state.active - result.loss, study, learned, requests, result, log: [result, ...state.log] };
}

export function restore(raw) {
  try {
    const state = JSON.parse(raw);
    if (!state || !Array.isArray(state.log) || !Array.isArray(state.learned) ||
        !state.requests || Array.isArray(state.requests) || !Number.isSafeInteger(state.active) ||
        state.active < 0 || state.active > initialState.maximum ||
        !state.learned.every(key => catalog.some(spell => spell.key === key)) ||
        !state.log.every(item => item && typeof item.token === "string" && Object.hasOwn(outcomes, item.outcome) && item.cost) ||
        !Object.entries(state.requests).every(([key, item]) => catalog.some(spell => spell.key === key) &&
          item?.cost?.ep > 0 && Number.isSafeInteger(item.cost.ep))) return initialState;
    const study = Object.fromEntries(Object.entries(state.study ?? {}).filter(([key, value]) =>
      catalog.some(spell => spell.key === key) && !state.learned.includes(key) && value &&
      Number.isInteger(value.required) && value.required >= 2 && value.required <= 10 &&
      Number.isInteger(value.modifier) && value.modifier >= 0 && value.modifier <= 11 &&
      Number.isInteger(value.streak) && value.streak >= 0 && value.streak < value.required));
    return { ...initialState, study, active: state.active, km: state.km === true, codexPermission: state.codexPermission !== false, learned: state.learned,
      requests: state.requests, log: state.log, result: state.log.find(entry => entry.token === state.result?.token) ?? null };
  } catch {
    return initialState;
  }
}
