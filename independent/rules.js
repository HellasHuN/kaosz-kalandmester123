import { spells } from "../src/varazslatAdatok.js";
import { academicMagicTrial, magicLimits } from "../src/magiaSzabalyok.js";
import { percentileResult } from "../src/teszt/trials.js";
import { rollDie } from "../src/teszt/dice.js";
import { effects } from "./effects.js";

const number = (key, label, min = 1, max) => ({ key, label, min, max });
const choice = (key, label, options) => ({ key, label, options });
const input = (key, label) => ({ key, label, text: true });
const parameters = {
  "emlekezeterosites": [number("ep", "Befektetett Ep", 10, 50)],
  "sebgyogyitas": [number("units", "Gyógyító k6-ok"), choice("rate", "KM által jóváhagyott Ep / k6", [10, 6])],
  "mozdulatlansag-allatra-szemelyre": [input("durations", "Célpontonkénti 60 szegmenses egységek (pl. 1, 2)")],
  "esszencia-mozgatasa": [choice("direction", "Irány", ["Pajzsba", "Aktív készletbe"])],
  "magikus-ellenvarazs": [number("ep", "Célvarázslat eredeti Ep-je"), number("power", "Célvarázslat ereje"), choice("item", "Célhatás", ["Varázslat", "Varázstárgy"])],
  "rosszakarat-joakarat": [choice("intent", "Érzelem", ["Jóakarat", "Rosszakarat"])],
  "erzekenyseg-magiara": [input("reference", "Érintett formula neve"), number("ep", "A kiválasztott formula alap-Ep-je")],
  "immunitas-varazslatra": [input("reference", "A már ismert vagy megtapasztalt formula"), number("ep", "A kiválasztott formula alap-Ep-je")],
  "varazslat-atruhazas": [input("reference", "Átadott formulák és előzetes dobások"), number("ep", "Átadott formulák összes Ep-je", 1, 30)],
  "varazsszaj": [input("message", "Üzenet (legfeljebb 20 szó)"), input("trigger", "Kiváltó feltétel"), number("ep", "KM által jóváhagyott feltételköltség", 10, 50), number("repeats", "Ismétlések", 0), number("modifier", "KM által megadott nehézségemelés", 0, 6)],
  "fejlesztett-varazsszaj": [input("reference", "Átadott formula és előzetes dobása"), number("ep", "Átadott formula Ep-je", 1, 10), input("message", "Üzenet (legfeljebb 20 szó)"), input("trigger", "Kiváltó feltétel"), number("conditionEp", "KM által jóváhagyott feltételköltség", 10, 50), number("repeats", "Ismétlések", 0), number("modifier", "KM által megadott nehézségemelés", 0, 6)],
  "bunteto-tekintet": [input("gesture", "Egyszerű aktiváló mozdulat")],
};

const pricing = {
  "mozdulatlansag": { amount: 15, unit: "60 szegmens" },
  "bunteto-tekintet": { amount: 15, unit: "fénypászma", maxUnits: 4 },
};
const timed = {
  "mozdulatlansag": [60, "szegmens"], "gyorsitas": [60, "szegmens"], "lassitas": [60, "szegmens"],
  "kis-legendatan": [1, "perc"], "oltalmazo-kor": [1, "szegmens"], "alyak-kardvarazsa": [5, "szegmens"],
};

export const formulas = spells.filter(spell => spell.codex === "Kódexfüggetlen").map(spell => {
  const slug = spell.id.slice(9);
  const perUnit = pricing[slug] ?? (spell.ep.kind === "perUnit" ? spell.ep : null);
  return { ...spell, slug, effect: effects[slug], perUnit, fields: [
    ...(perUnit ? [number("units", "Mennyiség · " + perUnit.unit, 1, perUnit.maxUnits)] : []),
    ...(parameters[slug] ?? []),
  ] };
});

const stats = [75, 80, 70, 200, 75];
export const character = {
  name: "Éjrévi Liora és Arel testvér",
  stats,
  skills: { "Mágiahasználat (akadémikus)": 10, Mágiaelmélet: 10, Esszenciafelszabadítás: 10, "Esszenciapajzs-aktivizálás": 6 },
};
export const limits = magicLimits(character);
export const storageKey = "kaosz-independent-grimoire-v1";
export const newSession = () => ({
  activeEp: limits.activeEp, shield: Math.floor(limits.shield / 2), known: formulas.filter(spell => !["fejlesztett-magiadetekcio", "lassitas", "oltalmazo-kor", "varazslovedek"].includes(spell.slug)).map(spell => spell.id),
  permissions: [], prepared: [], log: [],
});
export function restore(raw) {
  const saved = JSON.parse(raw);
  if (!saved || !Number.isSafeInteger(saved.activeEp) || saved.activeEp < 0 || saved.activeEp > limits.activeEp ||
      !Number.isSafeInteger(saved.shield) || saved.shield < 0 || saved.shield > limits.shield ||
      !["known", "permissions", "prepared", "log"].every(key => Array.isArray(saved[key]))) throw new Error("Érvénytelen mentés.");
  if (![...saved.known, ...saved.permissions].every(id => formulas.some(spell => spell.id === id)) ||
      !saved.prepared.every(entry => entry && Number.isSafeInteger(entry.ep) && entry.ep > 0 && formulas.some(spell => spell.id === entry.spellId)) ||
      !saved.log.every(entry => entry && typeof entry.id === "string" && typeof entry.name === "string" &&
        ["success", "failure", "pending", "adjudicated"].includes(entry.status))) throw new Error("Sérült varázskönyv.");
  return saved;
}
const integer = (value, min, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= min && value <= max;
const error = message => ({ error: message });
const freeEp = state => state.activeEp - state.prepared.reduce((sum, entry) => sum + entry.ep, 0);
export { freeEp };

export function quote(spell, values, state) {
  const { slug, perUnit } = spell;
  const { units, ep, gm } = values;
  let duration = spell.duration;
  let difficulty = spell.difficulty;
  let castTime = spell.castTime;
  let power = spell.power;
  let detail = "";
  let parts = [];
  let transfer = 0;
  if (perUnit) {
    if (!integer(units, 1, perUnit.maxUnits)) return error("Add meg a szabályos mennyiséget.");
    parts = [[units + " × " + perUnit.unit, units * perUnit.amount]];
  } else if (spell.ep.kind === "fixed") {
    parts = [["Alapköltség", spell.ep.amount]];
  }
  if (timed[slug] && units) duration = units * timed[slug][0] + " " + timed[slug][1];
  switch (slug) {
    case "sebgyogyitas":
      if (!gm || ![6, 10].includes(values.rate) || !integer(units, 1, 5)) return error("A költségellentmondás miatt a KM válasszon költséget és 1–5 k6-ot.");
      parts = [[units + " × k6", units * values.rate]];
      break;
    case "mozdulatlansag":
      power = units > 1 ? 25 : 12;
      break;
    case "mozdulatlansag-allatra-szemelyre": {
      const times = Array.isArray(values.durations) ? values.durations : String(values.durations ?? "").split(/[, ]+/u).map(Number);
      if (!times.length || !times.every(value => integer(value, 1))) return error("Adj meg pozitív időegységet minden célpontra.");
      duration = times.map(value => value * 60).join(", ") + " szegmens";
      power = times.some(value => value > 1) ? "Erősített célpont: 20, alap: 10" : 10;
      parts = [["Célpontok", 18 * times.length], ["Hosszabbítások", 12 * times.reduce((sum, value) => sum + value - 1, 0)]];
      break;
    }
    case "esszencia-mozgatasa":
      if (!["Pajzsba", "Aktív készletbe"].includes(values.direction)) return error("Válaszd ki az áthelyezés irányát.");
      transfer = units * 20 * (values.direction === "Pajzsba" ? 1 : -1);
      if (state.shield + transfer < 0 || state.shield + transfer > limits.shield ||
          freeEp(state) - units * 5 - transfer < 0 || state.activeEp - units * 5 - transfer > limits.activeEp) return error("Az áthelyezés túllépné valamelyik készlet határát.");
      detail = Math.abs(transfer) + " Ep áthelyezése " + values.direction.toLocaleLowerCase("hu");
      break;
    case "magikus-ellenvarazs":
      if (!gm || !integer(ep, 1) || !integer(values.power, 1)) return error("A KM ellenőrizze az eredeti költséget és erőt.");
      castTime = values.power + " szegmens";
      if (values.item === "Varázstárgy") duration = "1–24 óra, KM szerint";
      parts = [["Eredeti varázslat", ep]];
      break;
    case "emlekezeterosites":
      if (!integer(ep, 10, 50)) return error("A befektetés 10–50 Ep lehet.");
      parts = [["Befektetés", ep]];
      detail = "A 25–50%-os felidézési esélyt a KM állapítja meg.";
      break;
    case "erzekenyseg-magiara":
    case "immunitas-varazslatra":
    case "varazslat-atruhazas":
      if (!gm || !values.reference?.trim() || !integer(ep, 1, slug === "varazslat-atruhazas" ? 30 : undefined)) return error("A KM ellenőrizze a formulát és az Ep-értéket.");
      parts = [[values.reference, ep]];
      if (slug === "varazslat-atruhazas") detail = "Az átvevő költsége " + ep * 2 + " Ep.";
      break;
    case "varazsszaj":
    case "fejlesztett-varazsszaj": {
      const advanced = slug === "fejlesztett-varazsszaj";
      const words = values.message?.trim().split(/\s+/u).filter(Boolean).length ?? 0;
      const condition = advanced ? values.conditionEp : ep;
      if (!gm || !values.trigger?.trim() || !integer(words, 1, 20) || !integer(condition, 10, 50) ||
          !integer(values.repeats, 0) || !integer(values.modifier, 0, 6)) return error("Az üzenet, a kiváltó feltétel és a KM jóváhagyása szükséges.");
      parts = [["Üzenet szavai", words], ["Feltétel", condition], ["Ismétlések", values.repeats * 5]];
      if (advanced) {
        if (!values.reference?.trim() || !integer(ep, 1, 10)) return error("Add meg az előre kidobott, legfeljebb 10 Ep-s formulát.");
        parts.push(["Átadott formula háromszoros ára", ep * 3]);
      }
      difficulty += values.modifier;
      break;
    }
    case "veregetes":
      parts = [["Aktiválás", 1], ["Elvesző maradék", Math.max(0, state.activeEp - 1)]];
      detail = "A további varázsláshoz Fp, fél Fp-nél Szívósságpróba, 20%-nál Tudatpróba kell.";
      break;
    case "rosszakarat-joakarat":
      if (!["Jóakarat", "Rosszakarat"].includes(values.intent)) return error("Válassz jó- vagy rosszakaratot.");
      detail = (values.intent === "Jóakarat" ? "+" : "−") + units + " a célszámokhoz.";
      break;
    case "bunteto-tekintet":
      if (!values.gesture?.trim()) return error("Add meg az aktiváló mozdulatot.");
      detail = values.gesture + " · " + units + " fénypászma";
      break;
    case "varazslovedek":
      detail = units + " lövedék, találatonként 3 Fp.";
      break;
    default:
      break;
  }
  const total = parts.reduce((sum, [, amount]) => sum + amount, 0);
  if (!integer(total, 1)) return error("Az Ep-költség nem állapítható meg.");
  return { ep: total, baseEp: slug === "veregetes" ? 1 : total, parts, difficulty, duration, castTime, power, detail, transfer };
}

export const eligible = (state, spell, path) => path === "sacred" ? state.permissions.includes(spell.id) : state.known.includes(spell.id);
export const targetFor = (spell, path, difficulty) => academicMagicTrial(path === "sacred"
  ? { skills: { "Mágiahasználat (akadémikus)": 8 } } : character, {}, spell, difficulty).target;

export function prepare(state, spell, cost, approved) {
  if (!approved || !eligible(state, spell, "sacred") || cost.error || cost.ep > Math.min(freeEp(state), limits.release)) return state;
  return { ...state, prepared: [...state.prepared, { spellId: spell.id, ep: cost.ep }] };
}

export function cast(state, spell, values, path, id, random = Math.random) {
  if (!values.confirmed || !eligible(state, spell, path) || state.log.some(entry => entry.id === id)) return state;
  const cost = quote(spell, values, state);
  const reservation = path === "sacred" ? state.prepared.findIndex(entry => entry.spellId === spell.id && entry.ep === cost.ep) : -1;
  if (cost.error || (path === "sacred" && reservation < 0) || cost.ep > freeEp(state) + (reservation < 0 ? 0 : cost.ep) ||
      cost.baseEp > limits.release) return state;
  const target = targetFor(spell, path, cost.difficulty);
  const gmDecision = values.mode === "gm" && values.gm && values.reason?.trim() && ["success", "failure"].includes(values.decision);
  const roll = values.mode === "auto" ? rollDie(100, random) : values.mode === "manual" ? values.roll : null;
  const result = gmDecision ? values.decision : percentileResult(target, roll);
  if (result === "invalid" || !result) return state;
  const outcome = roll === 100 ? "Fatális rontás · Sorsdobás szükséges" : roll === 1 && target > 1 ? "Abszolút siker"
    : result === "failure" && roll !== null && roll - target >= 30 ? "Spontán visszahatás" : "";
  const pending = Boolean(outcome);
  const ep = pending ? 0 : result === "success" ? cost.ep : cost.baseEp;
  const transfer = result === "success" && !pending ? cost.transfer : 0;
  const damageDice = result === "success" && ["sebokozas", "sebgyogyitas"].includes(spell.slug)
    ? Array.from({ length: values.units }, () => rollDie(6, random)) : [];
  const entry = { id, name: spell.name, spellId: spell.id, path, status: pending ? "pending" : result,
    result, roll, target, ep, quotedEp: cost.ep, duration: cost.duration, outcome, transfer: cost.transfer,
    detail: [cost.detail, damageDice.length ? "k6: " + damageDice.join(" + ") + " = " + damageDice.reduce((a, b) => a + b, 0) + " Fp" : ""].filter(Boolean).join(" · "),
    note: gmDecision ? values.reason : "", when: new Date().toISOString() };
  return { ...state, activeEp: state.activeEp - ep - transfer, shield: state.shield + transfer,
    prepared: state.prepared.filter((_, index) => index !== reservation), log: [entry, ...state.log] };
}

export function adjudicate(state, id, ep, note, gm) {
  const entry = state.log.find(item => item.id === id && item.status === "pending");
  if (!gm || !entry || !integer(ep, 0, freeEp(state)) || !note.trim()) return state;
  const transfer = entry.result === "success" ? entry.transfer : 0;
  if (state.shield + transfer < 0 || state.shield + transfer > limits.shield ||
      freeEp(state) - ep - transfer < 0 || state.activeEp - ep - transfer > limits.activeEp) return state;
  return { ...state, activeEp: state.activeEp - ep - transfer, shield: state.shield + transfer,
    log: state.log.map(item => item.id === id ? { ...item, ep, note, status: "adjudicated" } : item) };
}
