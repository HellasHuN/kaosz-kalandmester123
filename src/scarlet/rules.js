import { academicMagicTrial, magicLimits, spellAccess } from "../magiaSzabalyok.js";
import { spells } from "../varazslatAdatok.js";
import { effects } from "./effects.js";

const slug = spell => spell.id.slice("official:".length);
export const catalog = spells.filter(spell => spell.codex === "Skarlát").map(spell => ({
  ...spell,
  castTime: /^\d+$/u.test(spell.castTime) ? spell.castTime + " szegmens" : spell.castTime,
  ep: slug(spell) === "tuzgolyo"
    ? {...spell.ep, step: 1, label: "Legalább 30 Ep"}
    : spell.ep,
  slug: slug(spell),
  effect: effects[slug(spell)],
}));

const unitsBySpell = {
  fellobbanas: [5, "Növelési lépések"],
  tuznyil: [5, "Sebzéskockák (d6)"],
  "hideg-tuz": [10, "Átmérő (méter)"],
  tuzbillog: [32, "Érintések"],
  tuziranyitas: [2, "Elmozdulás (méter)"],
  "hivogato-langok": [5, "Öt Ep-es egységek"],
  "az-elet-tuze": [2, "Pótlandó Fp"],
};
const integer = (value, min, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(value) && value >= min && value <= max;

export function parameters(spell) {
  if (spell.ep.kind === "targetVariant") return [{key: "other", label: "Célpont", options: [[false, "Önmaga"], [true, "Más személy"]]}];
  if (spell.slug === "taszito-langok") return [{key: "ep", label: "Változat", options: [[35, "Alap (35 Ep)"], [70, "Fejlesztett (70 Ep)"]]}];
  if (spell.ep.kind === "approvedEp") return [{key: "ep", label: "Befektetett Ep", min: spell.ep.min, step: spell.ep.step}];
  const fields = [];
  if (spell.ep.kind === "perUnit" || unitsBySpell[spell.slug]) {
    fields.push({key: "units", label: unitsBySpell[spell.slug]?.[1] ?? spell.ep.unit, min: 1, max: spell.slug === "langcsapok" ? 5 : undefined});
  }
  if (spell.slug === "tuziranyitas") fields.push({key: "size", label: "Láng mérete (fáklyányi)", min: 1});
  return fields;
}

export function quote(spell, {units = 1, size = 1, ep = spell.ep.min ?? 35, other = false} = {}) {
  let cost = null;
  let difficulty = spell.difficulty;
  let power = spell.power;
  const {kind, amount, min, step} = spell.ep;
  if (kind === "fixed") cost = amount;
  if (kind === "targetVariant" && typeof other === "boolean") {
    ({ep: cost, difficulty} = spell.ep[other ? "other" : "self"]);
    power = other ? 50 : 20;
  }
  if (kind === "approvedEp" && integer(ep, min) && (ep - min) % step === 0) cost = ep;
  if (kind === "perUnit" && integer(units, 1, spell.slug === "langcsapok" ? 5 : undefined)) cost = amount * units;
  const unit = unitsBySpell[spell.slug]?.[0];
  if (unit && integer(units, 1) && integer(size, 1)) cost = unit * units * (spell.slug === "tuziranyitas" ? size : 1);
  if (spell.slug === "taszito-langok" && [35, 70].includes(ep)) {
    cost = ep;
    power = ep === 70 ? 76 : 38;
  }
  if (spell.slug === "tuzgat" && cost !== null) power = 30 + (cost - 18) / 2;
  return {ep: integer(cost, 1) ? cost : null, difficulty, power};
}

export const fateEffects = {
  good: "Jósors: spontán mágikus visszahatás.",
  neutral: "Semleges zóna: visszahatás és a befektetett Ep kiégése.",
  bad: "Balsors: a KM választ a maradandó főértékvesztés, egyéb tartós károsodás, a mágia elvesztése vagy az esszenciaszörnyek támadása közül.",
};

export function outcomeEffect(spell, inputs, price, level, zone) {
  const units = inputs.units ?? 1;
  const details = {
    tuzgolyo: `${price.ep} Fp 10 méteren belül, 2d10 Fp 10–20 méteren.`,
    tuznyil: `${units}d6 Fp találat esetén, kitérés és mágikus ellenállás előtt.`,
    fellobbanas: `${units + 1}-szeres lángméret és ${30 * level} szegmens.`,
    tuzgat: `${price.power} Erő és ${100 * level} szegmens.`,
    "tuztol-vedo-varazs": `${units} perc védelem.`,
    "izzo-tenyer": `${units * 100} szegmens.`,
    "izzo-tekintet": `${units * 10} szegmens.`,
    "hideg-tuz": `${units} m átmérő és ${units} perc.`,
    langkard: `${units * 50} szegmens.`,
    langpenge: `${units * 50} szegmens.`,
    tuzaura: `${units * 50} szegmens.`,
    "suttogo-langok": `${50 * level} mérföld és ${2 * level} perc.`,
    tuzfal: `Legfeljebb ${level} m széles.`,
    tuzketrec: `${10 * level} perc.`,
    tuzbillog: `${units} jel.`,
    tuzsereg: `${6 * level} tűzmanó.`,
    tuzgyuru: `${25 * level} szegmens.`,
    femizzitas: `${50 + 10 * level} szegmens.`,
    tuziranyitas: `${units} m elmozdulás, ${inputs.size ?? 1} fáklyányi láng, ${10 * level} perc.`,
    langcsapok: `${units} csáp, ${level}/${Math.floor(level / 2)} támadó/védőszint, ${20 * level} szegmens.`,
    "ostest-tuz": `${100 * level} szegmens.`,
    szikraeso: `30 szegmens felhőképződés, majd ${25 * level} szegmens zápor.`,
    "izzo-eso": `30 szegmens felhőképződés, majd ${25 * level} szegmens zápor.`,
    tuzcsapas: `${level}d10 Fp, legfeljebb ${zone / 2} m távolságban.`,
    "taszito-langok": price.ep === 70 ? "20 m sugár, belül 9d10, kívül 4d10 Fp." : "10 m sugár, 4d10 Fp.",
    "hivogato-langok": `KM dönt a hatóidőről: a leírás szerint ${units} percig nézik a lángot, a mező szerint ${price.ep / 10} perc.`,
    langtenger: `${25 * level} szegmens.`,
    "ovo-lang": `${level} m hatótáv, ${30 * level} szegmens.`,
    "pusztito-langforgeteg": `${10 * level} szegmens.`,
    "az-elet-tuze": `Legfeljebb ${units} elvesztett saját Fp pótlása.`,
  };
  return details[spell.slug] ? details[spell.slug] + " " + spell.effect : spell.effect;
}

export function createSession() {
  const character = {
    name: "Vöröskő",
    stats: [60, 60, 65, 100, 50],
    adjustments: [0, 0, 0, 20, 0],
    skills: {"Mágiahasználat (akadémikus)": 10, Mágiaelmélet: 10, Esszenciafelszabadítás: 10, "Elhivatottság*": 10},
  };
  const limits = magicLimits(character);
  return {
    character, active: limits.activeEp, shield: limits.shield, specialization: true,
    known: catalog.filter(spell => spell.slug !== "hoguta").map(spell => spell.id),
    training: {}, prayers: [], log: [],
  };
}

export function componentText(spell, specialization) {
  if (!specialization || !spell.components.includes("anyagi (lángnyelv)")) return spell.components;
  return spell.components.replace("anyagi (lángnyelv)", "lángnyelv (elhagyható)");
}

export function resources(state) {
  const limits = magicLimits(state.character);
  return {...limits, free: state.active - state.prayers.reduce((sum, prayer) => sum + prayer.ep, 0)};
}

function profile(state, sacred) {
  const level = sacred ? state.character.skills["Elhivatottság*"] : state.character.skills["Mágiahasználat (akadémikus)"];
  return {
    level,
    character: {...state.character, skills: {...state.character.skills, "Mágiahasználat (akadémikus)": level}},
    magic: {
      patron: "Bemutató papság (KM-engedélyezett)", sacredCodices: ["Skarlát"], restrictedSpells: [],
      acquisitions: state.known.map(spellId => ({spellId, form: "academic"})),
    },
  };
}

export function check(state, spell, inputs, {form = "academic", training = false, modifier = 0} = {}) {
  const price = quote(spell, inputs);
  const sacred = form === "sacred";
  const {character, magic, level} = profile(state, sacred);
  const limits = resources(state);
  const prayer = sacred ? state.prayers.find(item => item.spellId === spell.id && item.ep === price.ep &&
    item.difficulty === price.difficulty && item.power === price.power && item.variant === variant(spell, inputs)) : undefined;
  const access = spellAccess(character, magic, {...spell, difficulty: price.difficulty}, form);
  const base = academicMagicTrial(character, {...magic, academicSpecialization: null}, spell, price.difficulty + (training ? modifier : 0)).target;
  const result = {price, level, limits, prayer, target: base};
  if (!access.allowed && (sacred || !training)) return {...result, error: access.reasons.join(" ")};
  if (!sacred && !training && !state.known.includes(spell.id)) return {...result, error: "A formula még nincs elsajátítva."};
  if (price.ep === null || base === null || !Number.isInteger(modifier) || (training && !integer(modifier, 0, 11))) return {...result, error: "Érvénytelen paraméter vagy próbacélszám."};
  if (price.ep > limits.release || price.ep > limits.free + (prayer?.ep ?? 0)) return {...result, error: "Kevés a szabad vagy felszabadítható Ep."};
  if (sacred && !prayer) return {...result, error: "Ehhez a változathoz előbb varázslatkérő ima szükséges."};
  return {...result, target: training ? base : Math.max(0, Math.min(100, base + modifier))};
}

const variant = (spell, inputs) => JSON.stringify(parameters(spell).map(field =>
  inputs[field.key] ?? (field.options ? field.options[0][0] : field.min)));

export function requestPrayer(state, spell, inputs, id, confirmed, invocation = 1) {
  const {ep, difficulty, power} = quote(spell, inputs);
  const limits = resources(state);
  if (!confirmed || !integer(invocation, 1, 3) || ep === null || ep > limits.free || ep > limits.release ||
      state.prayers.some(prayer => prayer.id === id)) return state;
  return {...state, prayers: [...state.prayers, {id, spellId: spell.id, ep, difficulty, power,
    variant: variant(spell, inputs), invocation, prayerSegments: 10 * ep}]};
}

export function cast(state, spell, inputs, action) {
  if (!action.confirmed || state.log.some(entry => entry.id === action.id)) return state;
  const {price, target, level, limits, prayer, error} = check(state, spell, inputs, action);
  const manual = action.roll == null;
  if (error || (manual ? !action.km || !["success", "failure"].includes(action.ruling) : !integer(action.roll, 1, 100))) return state;
  if (action.training && (!action.km || action.form === "sacred" || !integer(action.required, 2, 10) || state.known.includes(spell.id))) return state;
  let outcome = action.ruling;
  if (!manual) {
    if (action.roll === 100) outcome = "critical-failure";
    else if (action.roll === 1 && target > 1) outcome = "critical-success";
    else outcome = action.roll <= target ? "success" : "failure";
  }
  const succeeded = outcome === "success" || outcome === "critical-success";
  const backlash = !succeeded && (action.training || outcome === "critical-failure" || (!manual && action.roll - target >= 30));
  const notes = [];
  if (succeeded) notes.push(outcomeEffect(spell, inputs, price, level, limits.zoneM));
  else {
    notes.push("A varázslat nem jött létre. Az elmondás ideje eltelt, a befektetett Ep kiáramlott.");
    if (backlash) notes.push("Visszahatás. Spontán mágia és következményei a KM elbírálásával.");
    if (outcome === "critical-failure" && spell.slug !== "pusztito-langforgeteg") notes.push("A 00 miatt Sorsdobás szükséges.");
    if (spell.slug === "az-elet-tuze") notes.push("Égés: legalább 1d6 Fp.");
    if (spell.slug === "pusztito-langforgeteg") notes.push("A rontás a varázsló halálát okozza.");
  }
  if (outcome === "critical-success") notes.push("Abszolút siker. A KM állapítja meg a kedvező többlethatást.");
  const count = succeeded ? (state.training[spell.id] ?? 0) + 1 : 0;
  const known = action.training && count >= action.required ? [...state.known, spell.id] : state.known;
  const entry = {id: action.id, spellId: spell.id, spellName: spell.name, form: action.form ?? "academic",
    roll: action.roll, target, spent: price.ep, outcome, effect: notes.join(" "),
    pending: backlash || outcome === "critical-success" || (succeeded && spell.slug === "hivogato-langok") ,
    fateRequired: outcome === "critical-failure" && spell.slug !== "pusztito-langforgeteg",
    inputs, recordedAt: action.recordedAt, manual};
  return {...state, active: state.active - price.ep, known,
    training: action.training ? {...state.training, [spell.id]: count} : state.training,
    prayers: prayer ? state.prayers.filter(item => item.id !== prayer.id) : state.prayers,
    log: [...state.log, entry]};
}

export function adjudicate(state, id, {km, note, refund = 0, fate}) {
  const entry = state.log.find(item => item.id === id);
  if (!km || !entry?.pending || !note.trim() || (entry.fateRequired && !Object.hasOwn(fateEffects, fate)) || !integer(refund, 0, entry.outcome === "critical-success" ? entry.spent : 0)) return state;
  return {...state, active: Math.min(resources(state).activeEp, state.active + refund),
    log: state.log.map(item => item.id === id ? {...item, pending: false, ruling: note.trim(), refund, fate} : item)};
}
