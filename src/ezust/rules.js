import { spells } from '../varazslatAdatok.js';
import { academicMagicTrial, availableMagicEp, magicLimits, readMagic, sacredRequestLimit, spellAccess, spellCost } from '../magiaSzabalyok.js';
import { formulas } from './formulas.js';

export const silverSpells = spells.filter(spell => spell.codex === 'Ezüst').map(spell => {
  const key = spell.id.split(':')[1];
  return { ...spell, bookDuration:spell.duration, ...formulas[key], key, school: spell.type.includes('anyagmágia') ? 'Anyagmágia' : spell.type.includes('térmágia') ? 'Térmágia' : 'Időmágia' };
});
const level = 10;
export const character = {
  stats: [55, 55, 75, 200, 50],
  skills: {'Mágiahasználat (akadémikus)': level, 'Mágiaelmélet': level, 'Elhivatottság*': level, 'Esszenciafelszabadítás': 10},
};
const limits = magicLimits(character);
export const fresh = () => ({
  ep: limits.activeEp, specialized: false, known: silverSpells.map(spell => spell.id), prayers: {}, log: [], chain: null,
});
const magicFor = s => readMagic({magic: {
  activeEp: s.ep, patron: 'Tesztpapság (KM-engedély)', sacredCodices: ['Ezüst'],
  academicSpecialization: s.specialized ? {codex:'Ezüst'} : null,
  acquisitions: [...s.known.map(spellId => ({spellId, form:'academic'})), ...Object.entries(s.prayers).map(([spellId, prayer]) => ({spellId, form:'sacred', ep:prayer.ep}))],
}});
const checkedFields = (spell, params) => spell.fields.every(field => {
  const value = params[field.key];
  if (field.text) return typeof value === 'string' && value.trim().length > 0 && value.length <= 100;
  if (field.options) return field.options.includes(value);
  if (field.key === 'linked') return silverSpells.some(item => item.id === value && item.id !== spell.id);
  const max = typeof field.max === 'function' ? field.max(level) : field.max;
  return Number.isFinite(value) && value >= field.min && (max == null || value <= max) &&
    Math.abs((value - field.min) / field.step - Math.round((value - field.min) / field.step)) < 1e-7;
});
export const resources = s => ({...limits, free: availableMagicEp(character, magicFor(s))});
export function quote(spell, params, form, state = fresh()) {
  const valid = checkedFields(spell, params) && (spell.key !== 'levitalas' || params.height <= params.units * 10);
  const size = typeof spell.difficulty !== 'number';
  const difficulty = size ? (params.target === 'Élőlény' ? 8 : 5) : spell.difficulty;
  const ep = !valid ? null : size ? params.ep : spell.rate ? spell.rate * params.units : spellCost(spell, form, params).ep;
  const legalEp = Number.isSafeInteger(ep) && ep > 0 ? ep : null;
  const magic = magicFor(state);
  const access = spellAccess(character, magic, {...spell, difficulty}, form);
  // Alapkönyv, 160. o.: a papi próbán az Elhivatottság adja a Smaragd Tábla sorát.
  const actor = form === 'academic' ? character : { ...character, skills: {
    ...character.skills, 'Mágiahasználat (akadémikus)': character.skills['Elhivatottság*'],
  }};
  const trial = academicMagicTrial(actor, form === 'sacred' ? {...magic, academicSpecialization:null} : magic, spell, difficulty);
  return { ep: legalEp, difficulty, access, ...trial, power: size ? params.ep : spell.power,
    duration: valid && spell.duration instanceof Function ? spell.duration(params, level) : typeof spell.duration === 'string' ? spell.duration : '–',
  };
}
export function acquire(state, spell, params, form, confirmed) {
  const q = quote(spell, params, form, state);
  if (!confirmed || !q.access.allowed || q.access.recorded) return state;
  if (form === 'academic') return {...state, known: [...state.known, spell.id]};
  if (sacredRequestLimit(character, magicFor(state), q.ep)) return state;
  return {...state, prayers: {...state.prayers, [spell.id]: {ep:q.ep, params}}};
}
export function start(state, {spell, params, form, roll, confirmed, id, km, decision}) {
  if (!id || state.log.some(entry => entry.id === id)) return state;
  const q = quote(spell, params, form, state);
  const reservation = state.prayers[spell.id];
  const free = availableMagicEp(character, magicFor(state)) + (form === 'sacred' ? reservation?.ep ?? 0 : 0);
  if (!confirmed || !q.access.allowed || !q.access.recorded || q.ep == null || q.ep > free || q.ep > limits.release) return state;
  if (state.chain && (state.chain.spellId !== spell.id || state.chain.form !== form)) return state;
  if (form === 'sacred' && q.ep !== reservation?.ep) return state;
  if (roll == null ? !km || !['success','failure'].includes(decision) : !Number.isInteger(roll) || roll < 1 || roll > 100) return state;
  const linked = params.linked && silverSpells.find(item => item.id === params.linked);
  if (linked) {
    const target = quote(linked, defaults(linked), form, state);
    if (!target.access.allowed || !target.access.recorded) return state;
  }
  const outcome = roll == null ? decision : roll === 100 ? 'critical-failure' : roll === 1 && q.target > 1 ? 'critical-success' : roll <= q.target ? 'success' : 'failure';
  const success = outcome.endsWith('success');
  const pending = outcome.startsWith('critical') || roll != null && roll - q.target >= 30;
  const intendedEffect = spell.effect?.(params) ?? spell.details;
  const effect = success ? intendedEffect : outcome === 'critical-failure'
    ? 'Fatális rontás. Sorspróba kötelező; a zóna alapján a KM rögzíti a visszahatást és következményét.'
    : pending ? 'A célszám legalább 30 pontos túllépése. Visszahatás, KM-elbírálás szükséges.'
      : 'A varázslat nem jött létre; a befektetett Ep kiáramlott, és az elmondási idő eltelt.';
  const entry = {
    id, name: spell.name, form, params, ep:q.ep, roll, target:q.target, power:q.power,
    parameters: spell.fields.filter(field => field.key !== 'linked').map(field => [field.label,params[field.key]]),
    outcome, pending, duration:q.duration, effect, intendedEffect, linked: linked?.name, delayedBy:state.chain?.delay,
    recordedAt: new Date().toISOString(),
  };
  const prayers = {...state.prayers};
  if (form === 'sacred') delete prayers[spell.id];
  return { ...state, ep:state.ep - q.ep, prayers, chain:success && linked ? {spellId:linked.id, form, delay:50 * params.units} : null, log:[...state.log, entry] };
}
export const defaults = spell => Object.fromEntries(spell.fields.map(field => [field.key, field.initial]));
export function resolve(state, id, note, km, decision = '') {
  const entry = state.log.find(item => item.id === id && item.pending);
  if (!km || !note.trim() || !entry || !['', 'success', 'failure'].includes(decision)) return state;
  const effect = decision === 'success' ? entry.intendedEffect ?? note.trim() : decision === 'failure'
    ? 'A KM szerint a varázslat nem jött létre.' : entry.effect;
  return {...state, log:state.log.map(item => item === entry ? {
    ...entry, outcome:decision || entry.outcome, originalOutcome:entry.outcome,
    effect, pending:false, ruling:note.trim(),
  } : item)};
}
